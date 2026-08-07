from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import require_permission
from ..mappers import audit_out
from ..models import AuditLog, User
from ..schemas import AuditLogOut

router = APIRouter(prefix="/api/audit", tags=["audit"])


@router.get("", response_model=list[AuditLogOut])
def list_audit_logs(
    db: Session = Depends(get_db),
    _user: User = Depends(require_permission("VIEW_AUDIT_LOGS")),
):
    logs = db.query(AuditLog).order_by(AuditLog.timestamp.desc()).all()
    return [audit_out(log) for log in logs]
