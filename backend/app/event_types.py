"""Extensible registry of valid project event types and statuses.

New event types are added here (or via register_event_type) without touching
any endpoint or query logic. The ingestion API validates against these sets.
"""

EVENT_TYPES: set[str] = {
    "LOGIN",
    "LOGOUT",
    "FILE_UPLOADED",
    "FILE_PROCESSED",
    "FILE_PROCESSING_FAILED",
    "TRANSLATION_STARTED",
    "TRANSLATION_COMPLETED",
    "TRANSLATION_FAILED",
    "MODEL_SELECTED",
    "API_REQUEST",
    "API_ERROR",
    "ACCESS_GRANTED",
    "ACCESS_DENIED",
}

VALID_STATUSES: set[str] = {"SUCCESS", "FAILURE"}

# Canonical, display-friendly event type order for the UI.
EVENT_TYPE_ORDER: list[str] = [
    "LOGIN",
    "LOGOUT",
    "TRANSLATION_STARTED",
    "TRANSLATION_COMPLETED",
    "TRANSLATION_FAILED",
    "FILE_UPLOADED",
    "FILE_PROCESSED",
    "FILE_PROCESSING_FAILED",
    "MODEL_SELECTED",
    "API_REQUEST",
    "API_ERROR",
    "ACCESS_GRANTED",
    "ACCESS_DENIED",
]


def register_event_type(event_type: str) -> None:
    """Add a new event type at runtime (e.g. from an extension point)."""
    if not event_type or not event_type.strip():
        raise ValueError("event_type must be a non-empty string")
    EVENT_TYPES.add(event_type.strip().upper())
    if event_type.strip().upper() not in EVENT_TYPE_ORDER:
        EVENT_TYPE_ORDER.append(event_type.strip().upper())


def is_valid_event_type(event_type: str) -> bool:
    return event_type.strip().upper() in EVENT_TYPES


def is_valid_status(status: str) -> bool:
    return status.strip().upper() in VALID_STATUSES
