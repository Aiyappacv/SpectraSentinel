from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Request
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import require_permission
from ..excel import build_workbook
from ..mappers import audit_out
from ..models import AuditLog, User
from ..schemas import AuditLogOut
from ..services import audit_log

router = APIRouter(prefix="/api/audit", tags=["audit"])


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    real_ip = request.headers.get("x-real-ip")
    if real_ip:
        return real_ip.strip()
    return request.client.host if request.client else "unknown"


@router.get("", response_model=list[AuditLogOut])
def list_audit_logs(
    db: Session = Depends(get_db),
    _user: User = Depends(require_permission("VIEW_AUDIT_LOGS")),
):
    logs = db.query(AuditLog).order_by(AuditLog.timestamp.desc()).all()
    return [audit_out(log) for log in logs]


@router.get("/export")
def export_audit_logs(
    request: Request,
    db: Session = Depends(get_db),
    _user: User = Depends(require_permission("VIEW_AUDIT_LOGS")),
):
    # Read-only export of every historical audit log (nothing is deleted).
    logs = db.query(AuditLog).order_by(AuditLog.timestamp.desc()).all()

    headers = [
        "ID",
        "Timestamp",
        "User",
        "User Email",
        "Action",
        "Status",
        "IP Address",
        "Request ID",
        "Trace ID",
        "Metadata",
    ]

    rows = []
    for log in logs:
        ts = log.timestamp
        rows.append(
            [
                log.id,
                ts.replace(tzinfo=timezone.utc).strftime("%Y-%m-%d %H:%M:%S") if ts else "",
                log.user,
                log.user_email or "",
                log.action,
                log.status,
                log.ip or "",
                log.request_id or "",
                log.trace_id or "",
                str(log.data) if log.data else "",
            ]
        )

    buffer = build_workbook("Audit Logs", headers, rows)

    audit_log(
        db,
        _user.email,
        "AUDIT_EXPORT",
        _client_ip(request),
        user_id=str(_user.id),
        user_name=_user.name,
        user_email=_user.email,
        metadata={"format": "xlsx", "rows": len(logs)},
    )

    filename = f"audit_logs_{datetime.now(timezone.utc).strftime('%Y-%m-%d')}.xlsx"
    return StreamingResponse(
        buffer,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
