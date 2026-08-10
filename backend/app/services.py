from concurrent.futures import ThreadPoolExecutor
import logging
from typing import Optional

from sqlalchemy.orm import Session

from .models import AuditLog, Project, ProjectEvent, RefreshToken, utcnow
from .security import hash_refresh_token

logger = logging.getLogger("iam.audit")

# The monitored application that IAM's own activity is attributed to. This
# mirrors the "Translatrix" project seeded in seed.py (PROJECTS).
TRANSLATRIX_PROJECT_ID = "proj_translatrix_001"


class SessionTracker:
    """In-memory set of currently logged-in user emails (demo only)."""

    def __init__(self) -> None:
        self._logged_in: set[str] = set()

    def login(self, email: str) -> None:
        self._logged_in.add(email)

    def logout(self, email: str) -> None:
        self._logged_in.discard(email)

    def count(self) -> int:
        return len(self._logged_in)


session_tracker = SessionTracker()

# Avoid blocking the event loop with tiny synchronous DB writes.
_audit_pool = ThreadPoolExecutor(max_workers=2)


def issue_refresh_token(db: Session, user_id: int, token: str, expires_at) -> None:
    """Persist a refresh token so sessions survive backend restarts."""
    db.add(
        RefreshToken(
            token=hash_refresh_token(token),
            user_id=user_id,
            expires_at=expires_at,
        )
    )
    db.flush()


def refresh_token_valid(db: Session, user_id: int, token: str) -> bool:
    """True when the token was issued for this user, is not revoked and has not expired."""
    record = (
        db.query(RefreshToken)
        .filter(
            RefreshToken.token == hash_refresh_token(token),
            RefreshToken.user_id == user_id,
            RefreshToken.revoked_at.is_(None),
        )
        .first()
    )
    if not record:
        return False
    if record.expires_at < utcnow():
        db.delete(record)
        return False
    return True


def revoke_refresh_token(db: Session, token: str) -> None:
    record = db.query(RefreshToken).filter(RefreshToken.token == hash_refresh_token(token)).first()
    if record:
        db.delete(record)


def audit_log(
    db: Session,
    email: Optional[str],
    action: str,
    ip: Optional[str],
    user_id: Optional[str] = None,
    user_name: Optional[str] = None,
    user_email: Optional[str] = None,
    status: str = "SUCCESS",
    request_id: Optional[str] = None,
    trace_id: Optional[str] = None,
    metadata: Optional[dict] = None,
) -> None:
    try:
        log = AuditLog(
            user=email or "anonymous",
            user_id=user_id,
            user_name=user_name,
            user_email=user_email or email,
            action=action,
            status=status,
            ip=ip or "unknown",
            request_id=request_id,
            trace_id=trace_id,
            data=metadata,
        )
        db.add(log)
        db.commit()
    except Exception as exc:  # noqa: BLE001 - auditing must never break the request flow
        logger.error("Failed to record audit log for action '%s': %s", action, exc)
        db.rollback()
