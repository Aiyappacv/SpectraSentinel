from contextlib import asynccontextmanager
from datetime import datetime
import os

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import inspect as sa_inspect, text

from .config import settings
from .database import Base, engine
from .notifier import email_enabled, sms_enabled
from .routers import audit, auth, dashboard, events, profile, projects, users
from .seed import seed


def _ensure_phone_column() -> None:
    """Add the users.phone column to databases created before this feature."""
    if "users" not in sa_inspect(engine).get_table_names():
        return
    columns = {c["name"] for c in sa_inspect(engine).get_columns("users")}
    if "phone" not in columns:
        with engine.begin() as conn:
            conn.execute(text("ALTER TABLE users ADD COLUMN phone VARCHAR(20)"))
            print("  Added 'phone' column to users table (schema migration).")


def _ensure_audit_log_columns() -> None:
    """Add new audit_logs columns for rich event details."""
    if "audit_logs" not in sa_inspect(engine).get_table_names():
        return
    columns = {c["name"] for c in sa_inspect(engine).get_columns("audit_logs")}
    new_cols = {
        "user_id": "VARCHAR(150)",
        "user_name": "VARCHAR(200)",
        "user_email": "VARCHAR(200)",
        "status": "VARCHAR(20) DEFAULT 'SUCCESS'",
        "request_id": "VARCHAR(150)",
        "trace_id": "VARCHAR(150)",
        "metadata": "JSON",
    }
    with engine.begin() as conn:
        for col, col_type in new_cols.items():
            if col not in columns:
                conn.execute(text(f"ALTER TABLE audit_logs ADD COLUMN {col} {col_type}"))
                print(f"  Added '{col}' column to audit_logs table (schema migration).")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    _ensure_phone_column()
    _ensure_audit_log_columns()
    seed()
    delivery = []
    if email_enabled():
        delivery.append("email (SMTP)")
    if sms_enabled():
        delivery.append("SMS (Twilio)")
    if not delivery:
        delivery.append("console (SMTP/Twilio not configured)")
    print("=" * 63)
    print("  Spectra Sentinel backend is running -> http://localhost:8000")
    print("  Demo accounts:")
    print("    ADMIN    prathamaiyappacv@gmail.com / Pratham@172k3")
    print("    MANAGER  manager@iamdemo.com  / Manager@123")
    print("    EMPLOYEE employee@iamdemo.com / Employee@123")
    print(f"  OTP delivery: {' + '.join(delivery)}")
    print("=" * 63)
    if os.environ.get("VERCEL") and settings.database_url.startswith("sqlite"):
        print("  WARNING: running on Vercel with SQLite in /tmp. The database is")
        print("           ephemeral and per-instance, so audit logs and user data")
        print("           are NOT persistent. Set IAM_DATABASE_URL to a hosted")
        print("           MySQL database to keep audit logs across requests.")
        print("=" * 63)
    yield


app = FastAPI(title="Spectra Sentinel API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in settings.cors_origins.split(",")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _error_body(status_code: int, message: str, errors: dict | None = None) -> dict:
    body = {
        "success": False,
        "status": status_code,
        "message": message,
        "timestamp": datetime.now().isoformat(timespec="seconds"),
    }
    if errors:
        body["errors"] = errors
    return body


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(_request: Request, exc: RequestValidationError):
    errors = {}
    for err in exc.errors():
        location = err.get("loc") or []
        field = str(location[-1]) if location else "body"
        errors[field] = err.get("msg", "Invalid value")
    return JSONResponse(
        status_code=status.HTTP_400_BAD_REQUEST,
        content=_error_body(400, "Validation failed", errors),
    )


@app.exception_handler(status.HTTP_401_UNAUTHORIZED)
@app.exception_handler(HTTPException)
async def http_exception_handler(_request: Request, exc):
    if isinstance(exc, HTTPException):
        code = exc.status_code
        detail = exc.detail if isinstance(exc.detail, str) else "Request failed"
    else:
        code = 401
        detail = "Unauthorized"
    return JSONResponse(status_code=code, content=_error_body(code, detail))


app.include_router(auth.router)
app.include_router(users.router)
app.include_router(profile.router)
app.include_router(audit.router)
app.include_router(dashboard.router)
app.include_router(events.router)
app.include_router(projects.router)


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/")
def root():
    return {"app": "Spectra Sentinel API", "docs": "/docs", "health": "/api/health"}
