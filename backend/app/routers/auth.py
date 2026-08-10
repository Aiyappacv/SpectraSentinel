from typing import Optional
from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user
from ..config import settings
from ..mappers import user_out
from ..models import Otp, Role, User, utcnow
from ..notifier import deliver_otp, delivery_hint
from ..schemas import (
    ApiResponse,
    ForgotPasswordRequest,
    LoginOut,
    LoginPendingOut,
    LoginRequest,
    MessageOut,
    OtpVerifyRequest,
    RefreshTokenRequest,
    RegisterRequest,
    ResendOtpRequest,
    ResetPasswordRequest,
)
from ..security import (
    create_access_token,
    create_refresh_token,
    generate_otp,
    hash_password,
    otp_expiry_dt,
    refresh_token_expiry_seconds,
    verify_password,
)
from ..services import audit_log, issue_refresh_token, refresh_token_valid, revoke_refresh_token, session_tracker

router = APIRouter(prefix="/api/auth", tags=["auth"])


def _client_ip(request: Request) -> str:
    # Behind proxies (e.g. Vercel) request.client is the gateway, not the user.
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    real_ip = request.headers.get("x-real-ip")
    if real_ip:
        return real_ip.strip()
    return request.client.host if request.client else "unknown"


def _issue_login(db: Session, user: User, remember_me: bool) -> LoginOut:
    access = create_access_token(user)
    refresh = create_refresh_token(user, remember_me)
    expires_in = refresh_token_expiry_seconds(remember_me)
    issue_refresh_token(db, user.id, refresh, utcnow() + timedelta(seconds=expires_in))
    session_tracker.login(user.email)
    return LoginOut(
        accessToken=access,
        refreshToken=refresh,
        expiresIn=settings_access_expiry(),
        user=user_out(user),
    )


def settings_access_expiry() -> int:
    from ..config import settings

    return settings.access_token_expiration


@router.post("/register", response_model=ApiResponse[MessageOut], status_code=status.HTTP_201_CREATED)
def register(body: RegisterRequest, request: Request, db: Session = Depends(get_db)):
    email = body.email.strip().lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "An account with this email already exists")
    employee_role = db.query(Role).filter(Role.role_name == "EMPLOYEE").first()
    if not employee_role:
        raise HTTPException(status.HTTP_500_INTERNAL_SERVER_ERROR, "Default role EMPLOYEE not configured")

    user = User(
        name=body.name.strip(),
        email=email,
        password=hash_password(body.password),
        enabled=True,
        role=employee_role,
    )
    db.add(user)
    db.commit()
    audit_log(db, user.email, "REGISTRATION", _client_ip(request), user_id=str(user.id), user_name=user.name, user_email=user.email)
    return ApiResponse(success=True, message="Registration successful. Please login to continue.")


@router.post("/login", response_model=ApiResponse[LoginPendingOut])
def login(body: LoginRequest, request: Request, db: Session = Depends(get_db)):
    email = body.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()

    if not user or not verify_password(body.password, user.password):
        audit_log(db, email, "LOGIN_FAILED", _client_ip(request), user_email=email)
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid email or password")
    if not user.enabled:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Your account has been disabled. Contact an administrator.")

    otp = generate_otp()
    db.query(Otp).filter(Otp.email == user.email).delete()
    db.add(Otp(email=user.email, otp=otp, expiry=otp_expiry_dt(), remember_me=body.rememberMe))
    db.commit()

    delivery = deliver_otp(user.email, otp, "LOGIN", getattr(user, "phone", None))
    hint = delivery_hint(delivery)

    audit_log(db, user.email, "OTP_SENT", _client_ip(request), user_id=str(user.id), user_name=user.name, user_email=user.email)
    return ApiResponse(
        success=True,
        message=hint,
        data=LoginPendingOut(
            email=user.email,
            message=hint,
            otpExpiryMinutes=settings.otp_expiry_minutes,
        ),
    )


@router.post("/verify-otp", response_model=ApiResponse[LoginOut])
def verify_otp(body: OtpVerifyRequest, request: Request, db: Session = Depends(get_db)):
    email = body.email.strip().lower()
    stored = db.query(Otp).filter(Otp.email == email).first()
    if not stored:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "No verification code found. Please login again.")

    from ..models import utcnow

    if stored.expiry < utcnow():
        db.delete(stored)
        db.commit()
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Verification code has expired. Please login again.")
    if stored.otp != body.otp:
        audit_log(db, email, "OTP_VERIFICATION_FAILED", _client_ip(request), user_email=email, status="FAILURE")
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid verification code. Please try again.")

    db.delete(stored)

    user = db.query(User).filter(User.email == email).first()
    if not user:
        db.commit()
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "User not found")
    if not user.enabled:
        db.commit()
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Your account has been disabled. Contact an administrator.")

    result = _issue_login(db, user, stored.remember_me)
    db.commit()
    audit_log(db, user.email, "OTP_VERIFIED", _client_ip(request), user_id=str(user.id), user_name=user.name, user_email=user.email)
    audit_log(db, user.email, "LOGIN_SUCCESS", _client_ip(request), user_id=str(user.id), user_name=user.name, user_email=user.email)
    return ApiResponse(success=True, message="Login successful", data=result)


@router.post("/refresh", response_model=ApiResponse[LoginOut])
def refresh(body: RefreshTokenRequest, db: Session = Depends(get_db)):
    token = body.refreshToken

    from ..security import decode_token

    try:
        payload = decode_token(token)
    except Exception:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Refresh token is invalid, revoked or has expired. Please login again.")

    if payload.get("type") != "refresh":
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid token type")

    user = db.get(User, payload.get("uid"))
    if not user:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "User not found")
    if not user.enabled:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "User account is disabled")

    if not refresh_token_valid(db, user.id, token):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Refresh token is invalid, revoked or has expired. Please login again.")

    access = create_access_token(user)
    return ApiResponse(
        success=True,
        message="Token refreshed",
        data=LoginOut(accessToken=access, refreshToken=token, expiresIn=settings_access_expiry(), user=user_out(user)),
    )


@router.post("/logout", response_model=ApiResponse[MessageOut])
def logout(
    body: Optional[RefreshTokenRequest],
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if body and body.refreshToken:
        revoke_refresh_token(db, body.refreshToken)
        db.commit()
    session_tracker.logout(user.email)
    audit_log(db, user.email, "LOGOUT", _client_ip(request), user_id=str(user.id), user_name=user.name, user_email=user.email)
    return ApiResponse(success=True, message="Logged out successfully")


@router.post("/forgot-password", response_model=ApiResponse[MessageOut])
def forgot_password(body: ForgotPasswordRequest, request: Request, db: Session = Depends(get_db)):
    email = body.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "If an account exists for this email, a reset code has been sent",
        )

    otp = generate_otp()
    db.query(Otp).filter(Otp.email == email).delete()
    db.add(Otp(email=email, otp=otp, expiry=otp_expiry_dt()))
    db.commit()

    user_phone = getattr(user, "phone", None)
    delivery = deliver_otp(email, otp, "PASSWORD RESET", user_phone)
    hint = delivery_hint(delivery)

    audit_log(db, email, "PASSWORD_RESET_REQUESTED", _client_ip(request), user_email=email)
    return ApiResponse(success=True, message=hint)


@router.post("/reset-password", response_model=ApiResponse[MessageOut])
def reset_password(body: ResetPasswordRequest, request: Request, db: Session = Depends(get_db)):
    email = body.email.strip().lower()
    from ..models import utcnow

    stored = db.query(Otp).filter(Otp.email == email).first()
    if not stored:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "No reset code found. Please request a new one.")
    if stored.expiry < utcnow():
        db.delete(stored)
        db.commit()
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Reset code has expired. Please request a new one.")
    if stored.otp != body.otp:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid reset code. Please try again.")

    db.delete(stored)
    user = db.query(User).filter(User.email == email).first()
    if not user:
        db.commit()
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "User not found")
    user.password = hash_password(body.newPassword)
    db.commit()
    audit_log(db, user.email, "PASSWORD_CHANGE", _client_ip(request), user_id=str(user.id), user_name=user.name, user_email=user.email)
    return ApiResponse(success=True, message="Password has been reset successfully. Please login.")


@router.post("/resend-otp", response_model=ApiResponse[LoginPendingOut])
def resend_otp(body: ResendOtpRequest, request: Request, db: Session = Depends(get_db)):
    email = body.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "User not found. Please login again.")

    otp = generate_otp()
    db.query(Otp).filter(Otp.email == email).delete()
    db.add(Otp(email=email, otp=otp, expiry=otp_expiry_dt()))
    db.commit()

    user_phone = getattr(user, "phone", None)
    delivery = deliver_otp(email, otp, "LOGIN", user_phone)
    hint = delivery_hint(delivery)

    audit_log(db, email, "OTP_RESENT", _client_ip(request), user_id=str(user.id), user_name=user.name, user_email=user.email)
    return ApiResponse(
        success=True,
        message=hint,
        data=LoginPendingOut(
            email=email,
            message=hint,
            otpExpiryMinutes=settings.otp_expiry_minutes,
        ),
    )
