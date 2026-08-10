"""Extensible registry of valid project event types and statuses.

New event types are added here (or via register_event_type) without touching
any endpoint or query logic. The ingestion API validates against these sets.
"""

EVENT_TYPES: set[str] = {
    # Auth events
    "LOGIN",
    "LOGOUT",
    "REGISTER_COMPANY",
    "REFRESH_TOKEN",
    "GET_ME",
    "FORGOT_PASSWORD",
    "RESET_PASSWORD",
    "CHANGE_PASSWORD",
    "MFA_SETUP",
    "MFA_VERIFY",
    # Frontend auth events
    "FRONTEND_LOGIN",
    "FRONTEND_MFA_VERIFY",
    "FRONTEND_MFA_SETUP",
    "FRONTEND_REFRESH_TOKEN",
    "FRONTEND_GET_ME",
    "FRONTEND_LOGOUT",
    "FRONTEND_FORGOT_PASSWORD",
    "FRONTEND_RESET_PASSWORD",
    "FRONTEND_CHANGE_PASSWORD",
    "FRONTEND_REGISTER_COMPANY",
    # File events
    "FILE_UPLOAD",
    "FILE_LIST",
    "FILE_GET",
    "FILE_PROCESS",
    "FILE_EXTRACTION_JSON",
    "FILE_DOWNLOAD_EXTRACTION_SUMMARY",
    "FILE_DOWNLOAD_JSON",
    "FILE_PREVIEW",
    "FILE_DOWNLOAD",
    "FILE_DELETE",
    "FILE_CONTENT",
    "FILE_PAGE_IMAGE",
    "FILE_OCR_RETRY",
    "FILE_CLOUD_OCR",
    "FILE_TABLE_SAVE",
    "FILE_STEP_RETRY",
    # OCR events
    "OCR_PROCESS",
    "OCR_GET_RESULT",
    "OCR_GET_STATUS",
    # Extraction events
    "EXTRACT_CONTENT",
    "EXTRACT_GET_RESULT",
    "EXTRACT_GET_STATUS",
    # Translation events
    "DETECT_LANGUAGE",
    "TRANSLATE",
    "SAVE_TRANSLATION",
    "LIST_TRANSLATIONS",
    "GET_TRANSLATION",
    "DELETE_TRANSLATION",
    "DELETE_ALL_TRANSLATIONS",
    # Legacy events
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
    # Auth events
    "LOGIN",
    "LOGOUT",
    "REGISTER_COMPANY",
    "REFRESH_TOKEN",
    "GET_ME",
    "FORGOT_PASSWORD",
    "RESET_PASSWORD",
    "CHANGE_PASSWORD",
    "MFA_SETUP",
    "MFA_VERIFY",
    # Frontend auth events
    "FRONTEND_LOGIN",
    "FRONTEND_MFA_VERIFY",
    "FRONTEND_MFA_SETUP",
    "FRONTEND_REFRESH_TOKEN",
    "FRONTEND_GET_ME",
    "FRONTEND_LOGOUT",
    "FRONTEND_FORGOT_PASSWORD",
    "FRONTEND_RESET_PASSWORD",
    "FRONTEND_CHANGE_PASSWORD",
    "FRONTEND_REGISTER_COMPANY",
    # File events
    "FILE_UPLOAD",
    "FILE_LIST",
    "FILE_GET",
    "FILE_PROCESS",
    "FILE_EXTRACTION_JSON",
    "FILE_DOWNLOAD_EXTRACTION_SUMMARY",
    "FILE_DOWNLOAD_JSON",
    "FILE_PREVIEW",
    "FILE_DOWNLOAD",
    "FILE_DELETE",
    "FILE_CONTENT",
    "FILE_PAGE_IMAGE",
    "FILE_OCR_RETRY",
    "FILE_CLOUD_OCR",
    "FILE_TABLE_SAVE",
    "FILE_STEP_RETRY",
    # OCR events
    "OCR_PROCESS",
    "OCR_GET_RESULT",
    "OCR_GET_STATUS",
    # Extraction events
    "EXTRACT_CONTENT",
    "EXTRACT_GET_RESULT",
    "EXTRACT_GET_STATUS",
    # Translation events
    "DETECT_LANGUAGE",
    "TRANSLATE",
    "SAVE_TRANSLATION",
    "LIST_TRANSLATIONS",
    "GET_TRANSLATION",
    "DELETE_TRANSLATION",
    "DELETE_ALL_TRANSLATIONS",
    # Legacy events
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
