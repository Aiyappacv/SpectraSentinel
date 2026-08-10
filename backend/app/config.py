import os

from pydantic_settings import BaseSettings, SettingsConfigDict


def _default_database_url() -> str:
    # Vercel serverless filesystem is read-only except /tmp.
    if os.environ.get("VERCEL"):
        return "sqlite:////tmp/spectra_sentinel.db"
    return "sqlite:///./spectra_sentinel.db"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="IAM_", env_file=".env", extra="ignore")

    # Default to SQLite for zero-config setup. To use PostgreSQL or MySQL set
    # IAM_DATABASE_URL=postgresql://user:pass@localhost:5432/spectra_sentinel
    # IAM_DATABASE_URL=mysql+pymysql://root:root@localhost:3306/spectra_sentinel
    database_url: str = _default_database_url()

    jwt_secret: str = "spectra-sentinel-super-secret-key-for-jwt-tokens-0123456789"
    jwt_algorithm: str = "HS256"

    # Lifetime in seconds. 900 = 15 min access, 604800 = 7 days refresh.
    access_token_expiration: int = 900
    refresh_token_expiration: int = 604800

    otp_length: int = 6
    otp_expiry_minutes: int = 5

    cors_origins: str = "http://localhost:5173"

    # ------------------------------------------------------------------
    # Email delivery (SMTP). OTPs are emailed when smtp_host is set,
    # otherwise they fall back to the backend console.
    # ------------------------------------------------------------------
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from: str = "no-reply@iamdemo.local"
    smtp_from_name: str = "Spectra Sentinel"
    smtp_tls: bool = True

    # ------------------------------------------------------------------
    # SMS delivery (Twilio). OTPs are texted when twilio_account_sid is
    # set and the user has a phone number, otherwise console fallback.
    # ------------------------------------------------------------------
    twilio_account_sid: str = ""
    twilio_auth_token: str = ""
    twilio_from_number: str = ""

    # ------------------------------------------------------------------
    # Project event ingestion. Server-to-server key that external projects
    # (e.g. Translatrix) use to POST events to POST /api/events. Only a
    # SHA-256 hash is ever stored in the database.
    # ------------------------------------------------------------------
    translatrix_ingestion_key: str = ""


settings = Settings()
