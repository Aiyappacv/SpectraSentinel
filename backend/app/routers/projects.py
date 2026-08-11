import math
from collections import Counter
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import StreamingResponse
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import require_permission
from ..excel import build_workbook
from ..mappers import event_out, project_out
from ..models import Project, ProjectEvent, User, utcnow
from ..schemas import (
    EventCountOut,
    EventOut,
    PageOut,
    ProjectAnalyticsOut,
    ProjectOut,
    ProjectStatsOut,
    ProjectUserOut,
)

router = APIRouter(prefix="/api/projects", tags=["projects"])

ACTIVE_WINDOW_DAYS = 30
EVENTS_OVER_TIME_DAYS = 30

SORTABLE = {
    "timestamp": ProjectEvent.timestamp,
    "event_type": ProjectEvent.event_type,
    "status": ProjectEvent.status,
    "user_name": ProjectEvent.user_name,
}


def _get_project(db: Session, project_id: str) -> Project:
    project = db.query(Project).filter(Project.project_id == project_id.strip()).first()
    if not project:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Project not found")
    return project


def _user_key(event: ProjectEvent) -> str | None:
    """Stable identity for a Translatrix user (IAM does not authenticate them)."""
    return event.user_id or event.user_email or None


def _event_error(event: ProjectEvent) -> str:
    """Mirror the frontend's metadataError(): pull the error out of metadata."""
    metadata = event.data or {}
    for key in ("error", "message", "errorMessage"):
        value = metadata.get(key)
        if isinstance(value, str) and value:
            return value
    return ""


def _user_count(db: Session, project_id: str, *, since: Optional) -> int:
    query = db.query(
        func.count(func.distinct(func.coalesce(ProjectEvent.user_id, ProjectEvent.user_email)))
    ).filter(ProjectEvent.project_id == project_id)
    if since is not None:
        query = query.filter(ProjectEvent.timestamp >= since)
    return query.scalar() or 0


def _stats(db: Session, project_id: str) -> ProjectStatsOut:
    base = db.query(ProjectEvent).filter(ProjectEvent.project_id == project_id)
    total = base.count()
    ok = base.filter(ProjectEvent.status == "SUCCESS").count()
    failed = total - ok
    return ProjectStatsOut(
        totalUsers=_user_count(db, project_id, since=None),
        activeUsers=_user_count(
            db, project_id, since=utcnow() - timedelta(days=ACTIVE_WINDOW_DAYS)
        ),
        totalEvents=total,
        successfulEvents=ok,
        failedEvents=failed,
        successRate=round(ok / total * 100, 1) if total else 0.0,
    )


def _project_users(db: Session, project_id: str) -> list[ProjectUserOut]:
    events = (
        db.query(ProjectEvent)
        .filter(ProjectEvent.project_id == project_id)
        .order_by(ProjectEvent.timestamp.desc())
        .all()
    )
    by_key: dict[str, dict] = {}
    for event in events:
        key = _user_key(event)
        if not key:
            continue
        entry = by_key.setdefault(
            key,
            {
                "user_id": event.user_id,
                "user_name": event.user_name,
                "user_email": event.user_email,
                "last_activity": event.timestamp,
                "total": 0,
                "ok": 0,
                "fail": 0,
            },
        )
        entry["total"] += 1
        if event.status == "SUCCESS":
            entry["ok"] += 1
        else:
            entry["fail"] += 1
    return [
        ProjectUserOut(
            userId=entry["user_id"],
            userName=entry["user_name"],
            userEmail=entry["user_email"],
            lastActivity=entry["last_activity"].isoformat() + "Z" if entry["last_activity"] else None,
            totalEvents=entry["total"],
            successfulEvents=entry["ok"],
            failedEvents=entry["fail"],
        )
        for entry in by_key.values()
    ]


def _events_over_time(db: Session, project_id: str) -> list[EventCountOut]:
    today = utcnow().date()
    start = today - timedelta(days=EVENTS_OVER_TIME_DAYS - 1)
    cutoff = utcnow() - timedelta(days=EVENTS_OVER_TIME_DAYS - 1)
    rows = (
        db.query(ProjectEvent.timestamp)
        .filter(
            ProjectEvent.project_id == project_id,
            ProjectEvent.timestamp >= cutoff,
        )
        .all()
    )
    counts = Counter((ts).strftime("%Y-%m-%d") for (ts,) in rows)
    day = start
    result: list[EventCountOut] = []
    while day <= today:
        key = day.strftime("%Y-%m-%d")
        result.append(EventCountOut(date=key, count=counts.get(key, 0)))
        day += timedelta(days=1)
    return result


@router.get("", response_model=list[ProjectOut])
def list_projects(
    db: Session = Depends(get_db),
    _user: User = Depends(require_permission("VIEW_PROJECTS")),
):
    projects = db.query(Project).order_by(Project.project_name).all()
    return [project_out(p, _stats(db, p.project_id)) for p in projects]


@router.get("/{project_id}", response_model=ProjectOut)
def get_project(
    project_id: str,
    db: Session = Depends(get_db),
    _user: User = Depends(require_permission("VIEW_PROJECTS")),
):
    project = _get_project(db, project_id)
    return project_out(project, _stats(db, project.project_id))


@router.get("/{project_id}/events", response_model=PageOut[EventOut])
def list_project_events(
    project_id: str,
    user: Optional[str] = Query(None, description="Filter by user_id or user_email"),
    event_type: Optional[str] = Query(None, description="Filter by event type"),
    event_status: Optional[str] = Query(None, alias="status"),
    date_from: Optional[str] = Query(None, alias="from"),
    date_to: Optional[str] = Query(None, alias="to"),
    page: int = Query(0, ge=0),
    size: int = Query(50, ge=1, le=1000),
    sort_by: str = Query("timestamp"),
    sort_dir: str = Query("desc"),
    db: Session = Depends(get_db),
    _user: User = Depends(require_permission("VIEW_PROJECTS")),
):
    project = _get_project(db, project_id)
    query = db.query(ProjectEvent).filter(ProjectEvent.project_id == project.project_id)

    if user:
        term = user.strip()
        query = query.filter(
            or_(ProjectEvent.user_id == term, ProjectEvent.user_email == term)
        )
    if event_type:
        query = query.filter(ProjectEvent.event_type == event_type.strip().upper())
    if event_status:
        query = query.filter(ProjectEvent.status == event_status.strip().upper())
    if date_from:
        from ..routers.events import _parse_timestamp
        parsed = _parse_timestamp(date_from)
        if parsed:
            query = query.filter(ProjectEvent.timestamp >= parsed)
    if date_to:
        from ..routers.events import _parse_timestamp
        parsed = _parse_timestamp(date_to)
        if parsed:
            query = query.filter(ProjectEvent.timestamp <= parsed)

    total = query.count()
    column = SORTABLE.get(sort_by, ProjectEvent.timestamp)
    order = column.desc() if sort_dir.lower() == "desc" else column.asc()
    rows = query.order_by(order).offset(page * size).limit(size).all()

    return PageOut(
        content=[event_out(e) for e in rows],
        totalElements=total,
        totalPages=math.ceil(total / size) if total else 0,
        number=page,
        size=size,
    )


@router.get("/{project_id}/events/export")
def export_project_events(
    project_id: str,
    db: Session = Depends(get_db),
    _user: User = Depends(require_permission("VIEW_PROJECTS")),
):
    # Read-only export of every event for the project (nothing is deleted).
    project = _get_project(db, project_id)
    events = (
        db.query(ProjectEvent)
        .filter(ProjectEvent.project_id == project.project_id)
        .order_by(ProjectEvent.timestamp.desc())
        .all()
    )

    headers = [
        "Timestamp",
        "User",
        "User Email",
        "Event Type",
        "Status",
        "IP Address",
        "Request ID",
        "Trace ID",
        "Error",
        "Metadata",
    ]

    rows = []
    for event in events:
        ts = event.timestamp
        rows.append(
            [
                ts.replace(tzinfo=timezone.utc).strftime("%Y-%m-%d %H:%M:%S") if ts else "",
                event.user_name or event.user_id or event.user_email or "",
                event.user_email or "",
                event.event_type,
                event.status,
                event.ip_address or "",
                event.request_id or "",
                event.trace_id or "",
                _event_error(event),
                str(event.data) if event.data else "",
            ]
        )

    buffer = build_workbook(f"{project.project_name} Events", headers, rows)

    filename = f"{project.project_id}_events_{datetime.now(timezone.utc).strftime('%Y-%m-%d')}.xlsx"
    return StreamingResponse(
        buffer,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/{project_id}/users", response_model=list[ProjectUserOut])
def list_project_users(
    project_id: str,
    db: Session = Depends(get_db),
    _user: User = Depends(require_permission("VIEW_PROJECTS")),
):
    project = _get_project(db, project_id)
    return _project_users(db, project.project_id)


@router.get("/{project_id}/analytics", response_model=ProjectAnalyticsOut)
def get_project_analytics(
    project_id: str,
    db: Session = Depends(get_db),
    _user: User = Depends(require_permission("VIEW_PROJECTS")),
):
    project = _get_project(db, project_id)
    pid = project.project_id
    stats = _stats(db, pid)
    base = db.query(ProjectEvent).filter(ProjectEvent.project_id == pid)

    recent_activity = base.order_by(ProjectEvent.timestamp.desc()).limit(100).all()
    recent_failures = (
        base.filter(ProjectEvent.status == "FAILURE")
        .order_by(ProjectEvent.timestamp.desc())
        .limit(100)
        .all()
    )
    recent_successes = (
        base.filter(ProjectEvent.status == "SUCCESS")
        .order_by(ProjectEvent.timestamp.desc())
        .limit(100)
        .all()
    )
    total = stats.totalEvents
    return ProjectAnalyticsOut(
        totalUsers=stats.totalUsers,
        activeUsers=stats.activeUsers,
        totalEvents=total,
        successfulEvents=stats.successfulEvents,
        failedEvents=stats.failedEvents,
        successRate=stats.successRate,
        failureRate=round(stats.failedEvents / total * 100, 1) if total else 0.0,
        eventsOverTime=_events_over_time(db, pid),
        recentActivity=[event_out(e) for e in recent_activity],
        recentFailures=[event_out(e) for e in recent_failures],
        recentSuccesses=[event_out(e) for e in recent_successes],
        lastActivity=project.last_activity.isoformat() + "Z" if project.last_activity else None,
    )
