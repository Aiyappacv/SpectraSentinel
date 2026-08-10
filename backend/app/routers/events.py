from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from ..database import get_db
from ..event_types import is_valid_event_type, is_valid_status
from ..mappers import event_out
from ..models import Project, ProjectEvent
from ..schemas import ApiResponse, EventIngestRequest, EventOut
from ..security import hash_secret

router = APIRouter(prefix="/api", tags=["events"])

bearer_scheme = HTTPBearer(auto_error=False)


def _parse_timestamp(value: str | None) -> datetime:
    """Parse an ISO-8601 timestamp into naive UTC. Returns None for missing."""
    if not value:
        return None
    text = value.strip()
    if text.endswith("Z"):
        text = text[:-1] + "+00:00"
    try:
        parsed = datetime.fromisoformat(text)
    except ValueError:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "timestamp must be a valid ISO-8601 date-time (e.g. 2026-08-10T10:30:00Z)",
        )
    if parsed.tzinfo is not None:
        parsed = parsed.astimezone(timezone.utc).replace(tzinfo=None)
    return parsed


@router.post(
    "/events",
    response_model=ApiResponse[EventOut],
    status_code=status.HTTP_201_CREATED,
)
def ingest_event(
    body: EventIngestRequest,
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
):
    """Server-to-server ingestion endpoint for external projects.

    Authenticated with `Authorization: Bearer <project ingestion key>`.
    Only the SHA-256 hash of the key is stored in the database.
    """
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            "Missing ingestion credential. Provide Authorization: Bearer <ingestion key>",
        )

    project = db.query(Project).filter(Project.project_id == body.project_id.strip()).first()
    if not project:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Unknown project_id")

    if project.status != "active":
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Project is not active and cannot accept events",
        )

    if not project.ingestion_key_hash:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            "Ingestion is not configured for this project",
        )

    if not hash_secret(credentials.credentials.strip()) == project.ingestion_key_hash:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            "Invalid ingestion credential",
        )

    event_type = body.event_type.strip().upper()
    if not is_valid_event_type(event_type):
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            f"Invalid event_type '{body.event_type}'. Valid types: see /api/events/types",
        )

    event_status = body.status.strip().upper()
    if not is_valid_status(event_status):
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Invalid status. Must be 'SUCCESS' or 'FAILURE'",
        )

    event_time = _parse_timestamp(body.timestamp)
    if event_time is None:
        event_time = datetime.now(timezone.utc).replace(tzinfo=None)

    event = ProjectEvent(
        event_id=(body.event_id or "").strip() or None,
        project_id=project.project_id,
        user_id=(body.user_id or "").strip() or None,
        user_name=(body.user_name or "").strip() or None,
        user_email=(body.user_email or "").strip() or None,
        event_type=event_type,
        status=event_status,
        ip_address=(body.ip_address or "").strip() or None,
        timestamp=event_time,
        request_id=(body.request_id or "").strip() or None,
        trace_id=(body.trace_id or "").strip() or None,
        metadata=body.metadata,
    )
    db.add(event)
    project.last_activity = event_time
    db.commit()

    return ApiResponse(
        success=True,
        message="Event recorded",
        data=event_out(event),
    )


@router.get("/events/types", response_model=ApiResponse[list[str]])
def list_event_types():
    """Public list of supported event types (used for validation and UI filters)."""
    from ..event_types import EVENT_TYPE_ORDER

    return ApiResponse(
        success=True,
        message="Supported event types",
        data=list(EVENT_TYPE_ORDER),
    )
