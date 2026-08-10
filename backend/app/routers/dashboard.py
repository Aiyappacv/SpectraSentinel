from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user
from ..mappers import audit_out
from ..models import AuditLog, User
from ..schemas import DashboardStatsOut
from ..services import session_tracker

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/stats", response_model=DashboardStatsOut)
def get_stats(
    db: Session = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    total = db.query(User).count()
    admins = db.query(User).join(User.role).filter(User.role.has(role_name="ADMIN")).count()
    managers = db.query(User).join(User.role).filter(User.role.has(role_name="MANAGER")).count()
    employees = db.query(User).join(User.role).filter(User.role.has(role_name="EMPLOYEE")).count()

    recent_logins = (
        db.query(AuditLog)
        .filter(AuditLog.action == "LOGIN_SUCCESS")
        .order_by(AuditLog.timestamp.desc())
        .limit(100)
        .all()
    )
    recent_audit = db.query(AuditLog).order_by(AuditLog.timestamp.desc()).limit(100).all()

    return DashboardStatsOut(
        totalUsers=total,
        loggedInUsers=session_tracker.count(),
        admins=admins,
        managers=managers,
        employees=employees,
        recentLogins=[audit_out(log) for log in recent_logins],
        recentAuditLogs=[audit_out(log) for log in recent_audit],
    )
