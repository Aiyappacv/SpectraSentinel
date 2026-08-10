from datetime import timezone

from .models import AuditLog, Project, ProjectEvent, User
from .schemas import AuditLogOut, EventOut, ProjectOut, ProjectStatsOut, UserOut


def _utc_iso(value) -> str:
    """Serialize a naive-UTC timestamp as an explicit UTC ISO-8601 string."""
    return value.replace(tzinfo=timezone.utc).isoformat()


def user_out(user: User) -> UserOut:
    role = user.role
    permissions = (
        sorted(p.permission_name for p in role.permissions) if role else []
    )
    return UserOut(
        id=user.id,
        name=user.name,
        email=user.email,
        phone=user.phone,
        role=role.role_name if role else None,
        permissions=permissions,
        enabled=user.enabled,
        created_at=_utc_iso(user.created_at) if user.created_at else None,
    )


def audit_out(log: AuditLog) -> AuditLogOut:
    return AuditLogOut(
        id=log.id,
        user_id=log.user_id,
        user=log.user,
        user_name=log.user_name,
        user_email=log.user_email,
        action=log.action,
        status=log.status,
        ip=log.ip,
        request_id=log.request_id,
        trace_id=log.trace_id,
        metadata=log.data,
        timestamp=_utc_iso(log.timestamp) if log.timestamp else "",
    )


def event_out(event: ProjectEvent) -> EventOut:
    return EventOut(
        id=event.id,
        eventId=event.event_id,
        projectId=event.project_id,
        userId=event.user_id,
        userName=event.user_name,
        userEmail=event.user_email,
        eventType=event.event_type,
        status=event.status,
        ipAddress=event.ip_address,
        timestamp=_utc_iso(event.timestamp) if event.timestamp else "",
        requestId=event.request_id,
        traceId=event.trace_id,
        metadata=event.data,
        createdAt=_utc_iso(event.created_at) if event.created_at else "",
    )


def project_out(project: Project, stats: ProjectStatsOut | None = None) -> ProjectOut:
    return ProjectOut(
        projectId=project.project_id,
        projectName=project.project_name,
        description=project.description,
        status=project.status,
        createdAt=_utc_iso(project.created_at) if project.created_at else "",
        lastActivity=_utc_iso(project.last_activity) if project.last_activity else None,
        stats=stats or ProjectStatsOut(),
    )
