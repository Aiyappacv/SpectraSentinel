import math
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user, require_permission
from ..mappers import user_out
from ..models import Role, User
from ..schemas import (
    ApiResponse,
    CreateUserRequest,
    MessageOut,
    PageOut,
    RoleOut,
    UpdateUserRequest,
    UserOut,
)
from ..security import hash_password
from ..services import audit_log

router = APIRouter(tags=["users"])

SORTABLE = {
    "id": User.id,
    "name": User.name,
    "email": User.email,
    "createdAt": User.created_at,
}


def _client_ip(request: Request) -> str:
    return request.client.host if request.client else "unknown"


def _resolve_role(db: Session, role_name: Optional[str]) -> Role:
    name = (role_name or "EMPLOYEE").strip().upper()
    role = db.query(Role).filter(Role.role_name == name).first()
    if not role:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, f"Unknown role: {name}")
    return role


@router.get("/api/users", response_model=PageOut[UserOut])
def list_users(
    search: Optional[str] = Query(None),
    page: int = Query(0, ge=0),
    size: int = Query(10, ge=1, le=100),
    sort_by: str = Query("id"),
    sort_dir: str = Query("desc"),
    db: Session = Depends(get_db),
    requester: User = Depends(require_permission("VIEW_USERS")),
):
    query = db.query(User)
    if search:
        term = f"%{search.strip().lower()}%"
        query = query.filter(
            or_(User.name.ilike(term), User.email.ilike(term))
        )

    total = query.count()
    column = SORTABLE.get(sort_by, User.id)
    order = column.desc() if sort_dir.lower() == "desc" else column.asc()
    rows = query.order_by(order).offset(page * size).limit(size).all()

    audit_log(db, requester.email, "USER_LIST_VIEWED", None, user_id=str(requester.id), user_name=requester.name, user_email=requester.email)
    return PageOut(
        content=[user_out(u) for u in rows],
        totalElements=total,
        totalPages=math.ceil(total / size) if total else 0,
        number=page,
        size=size,
    )


@router.post("/api/users", response_model=ApiResponse[UserOut], status_code=status.HTTP_201_CREATED)
def create_user(
    body: CreateUserRequest,
    request: Request,
    db: Session = Depends(get_db),
    requester: User = Depends(require_permission("CREATE_USER")),
):
    email = body.email.strip().lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "A user with this email already exists")

    role = _resolve_role(db, body.role)
    user = User(
        name=body.name.strip(),
        email=email,
        phone=(body.phone or "").strip() or None,
        password=hash_password(body.password),
        enabled=True,
        role=role,
    )
    db.add(user)
    db.commit()
    audit_log(db, requester.email, "USER_CREATED", _client_ip(request), user_id=str(requester.id), user_name=requester.name, user_email=requester.email)
    audit_log(db, requester.email, f"ROLE_CHANGE: {role.role_name} assigned to {email}", _client_ip(request), user_id=str(requester.id), user_name=requester.name, user_email=requester.email)
    return ApiResponse(success=True, message="User created successfully", data=user_out(user))


@router.put("/api/users/{user_id}", response_model=ApiResponse[UserOut])
def update_user(
    user_id: int,
    body: UpdateUserRequest,
    request: Request,
    db: Session = Depends(get_db),
    requester: User = Depends(get_current_user),
):
    target = db.get(User, user_id)
    if not target:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"User not found with id: {user_id}")

    requester_role = requester.role.role_name if requester.role else None
    is_admin = requester_role == "ADMIN"
    is_manager = requester_role == "MANAGER"
    if not is_admin and not is_manager:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You are not allowed to edit users")
    if is_manager and (target.role is None or target.role.role_name != "EMPLOYEE"):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Managers can only edit employee details")

    new_email = body.email.strip().lower()
    if new_email != target.email and db.query(User).filter(User.email == new_email).first():
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "A user with this email already exists")

    role_changed = is_admin and body.role and target.role.role_name != body.role.strip().upper()

    target.name = body.name.strip()
    target.email = new_email
    if body.phone is not None:
        target.phone = body.phone.strip() or None
    if is_admin:
        target.enabled = body.enabled
        if role_changed:
            target.role = _resolve_role(db, body.role)
    db.commit()

    audit_log(db, requester.email, "USER_UPDATED", _client_ip(request), user_id=str(requester.id), user_name=requester.name, user_email=requester.email)
    if role_changed:
        audit_log(
            db,
            requester.email,
            f"ROLE_CHANGE: {new_email} role changed to {body.role.strip().upper()}",
            _client_ip(request),
            user_id=str(requester.id),
            user_name=requester.name,
            user_email=requester.email,
        )
    return ApiResponse(success=True, message="User updated successfully", data=user_out(target))


@router.delete("/api/users/{user_id}", response_model=ApiResponse[MessageOut])
def delete_user(
    user_id: int,
    request: Request,
    db: Session = Depends(get_db),
    requester: User = Depends(require_permission("DELETE_USER")),
):
    target = db.get(User, user_id)
    if not target:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"User not found with id: {user_id}")
    if target.email == requester.email:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "You cannot delete your own account")

    db.delete(target)
    db.commit()
    audit_log(db, requester.email, f"USER_DELETED: {target.email}", _client_ip(request), user_id=str(requester.id), user_name=requester.name, user_email=requester.email)
    return ApiResponse(success=True, message="User deleted successfully")


@router.get("/api/roles", response_model=list[RoleOut])
def list_roles(
    db: Session = Depends(get_db),
    _user: User = Depends(require_permission("ASSIGN_ROLES")),
):
    roles = db.query(Role).order_by(Role.role_name).all()
    return [
        RoleOut(
            id=r.id,
            role_name=r.role_name,
            permissions=sorted(p.permission_name for p in r.permissions),
        )
        for r in roles
    ]
