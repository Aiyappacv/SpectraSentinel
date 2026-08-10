from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user
from ..mappers import user_out
from ..models import User
from ..schemas import ApiResponse, UpdateProfileRequest, UserOut
from ..security import hash_password, verify_password
from ..services import audit_log

router = APIRouter(prefix="/api/profile", tags=["profile"])


def _client_ip(request: Request) -> str:
    return request.client.host if request.client else "unknown"


@router.get("", response_model=UserOut)
def get_profile(user: User = Depends(get_current_user)):
    return user_out(user)


@router.put("", response_model=ApiResponse[UserOut])
def update_profile(
    body: UpdateProfileRequest,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    password_change_requested = bool(body.newPassword)

    if password_change_requested:
        if not body.currentPassword:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Current password is required to change your password")
        if not verify_password(body.currentPassword, user.password):
            audit_log(db, user.email, "PASSWORD_CHANGE_FAILED", _client_ip(request), user_id=str(user.id), user_name=user.name, user_email=user.email, status="FAILURE")
            raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Current password is incorrect")

    if body.name:
        user.name = body.name.strip()
    if body.phone is not None:
        user.phone = body.phone.strip() or None
    if body.email and body.email.strip().lower() != user.email:
        new_email = body.email.strip().lower()
        if db.query(User).filter(User.email == new_email).first():
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "A user with this email already exists")
        user.email = new_email
    if password_change_requested:
        user.password = hash_password(body.newPassword)

    db.commit()
    audit_log(db, user.email, "PROFILE_UPDATED", _client_ip(request), user_id=str(user.id), user_name=user.name, user_email=user.email)
    if password_change_requested:
        audit_log(db, user.email, "PASSWORD_CHANGE", _client_ip(request), user_id=str(user.id), user_name=user.name, user_email=user.email)
    return ApiResponse(success=True, message="Profile updated successfully", data=user_out(user))
