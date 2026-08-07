from concurrent.futures import ThreadPoolExecutor
import logging
from typing import Optional

from sqlalchemy.orm import Session

from .models import AuditLog

logger = logging.getLogger("iam.audit")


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

# In-memory map of issued refresh tokens -> email (demo only).
# Replace with a `refresh_tokens` table / Redis in production.
refresh_store: dict[str, str] = {}

# Avoid blocking the event loop with tiny synchronous DB writes.
_audit_pool = ThreadPoolExecutor(max_workers=2)


def audit_log(db: Session, email: Optional[str], action: str, ip: Optional[str]) -> None:
    try:
        log = AuditLog(
            user=email or "anonymous",
            action=action,
            ip=ip or "unknown",
        )
        db.add(log)
        db.commit()
    except Exception as exc:  # noqa: BLE001 - auditing must never break the request flow
        logger.error("Failed to record audit log for action '%s': %s", action, exc)
        db.rollback()
