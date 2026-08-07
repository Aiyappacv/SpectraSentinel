from datetime import timezone

from .models import AuditLog, User
from .schemas import AuditLogOut, UserOut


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
        user=log.user,
        action=log.action,
        ip=log.ip,
        timestamp=_utc_iso(log.timestamp) if log.timestamp else "",
    )
