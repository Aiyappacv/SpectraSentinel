import hashlib
import secrets
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt

from .config import settings
from .models import User, utcnow


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(password: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode("utf-8"), hashed.encode("utf-8"))
    except ValueError:
        return False


def generate_otp() -> str:
    length = settings.otp_length
    # cryptographically secure, first digit 1-9 to keep 6-digit length
    return str(secrets.randbelow(9 * (10 ** (length - 1))) + 10 ** (length - 1))


def _encode(user: User, token_type: str, expires_seconds: int, authorities: list[str]) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": user.email,
        "uid": user.id,
        "type": token_type,
        "authorities": authorities,
        "iat": now,
        "exp": now + timedelta(seconds=expires_seconds),
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def authorities_for(user: User) -> list[str]:
    result: list[str] = []
    if user.role:
        result.append(f"ROLE_{user.role.role_name}")
        result.extend(sorted(p.permission_name for p in user.role.permissions))
    return result


def create_access_token(user: User) -> str:
    return _encode(user, "access", settings.access_token_expiration, authorities_for(user))


def create_refresh_token(user: User, remember_me: bool) -> str:
    expiry = refresh_token_expiry_seconds(remember_me)
    return _encode(user, "refresh", expiry, [])


def refresh_token_expiry_seconds(remember_me: bool) -> int:
    return settings.refresh_token_expiration * (2 if remember_me else 1)


def hash_refresh_token(token: str) -> str:
    """Store only a digest of the token so a DB leak does not expose live sessions."""
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def hash_secret(value: str) -> str:
    """SHA-256 digest for server-side secrets (ingestion keys, tokens)."""
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def decode_token(token: str) -> dict:
    return jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])


def otp_expiry_dt() -> datetime:
    return utcnow() + timedelta(minutes=settings.otp_expiry_minutes)
