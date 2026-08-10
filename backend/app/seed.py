from sqlalchemy.orm import Session

from .config import settings
from .database import SessionLocal
from .models import AuditLog, Permission, Project, Role, User
from .security import hash_password, hash_secret

ALL_PERMISSIONS = [
    "VIEW_DASHBOARD",
    "VIEW_USERS",
    "CREATE_USER",
    "EDIT_USER",
    "DELETE_USER",
    "ASSIGN_ROLES",
    "VIEW_AUDIT_LOGS",
    "UPDATE_OWN_PROFILE",
    "VIEW_PROJECTS",
]

ROLE_PERMISSIONS = {
    "ADMIN": set(ALL_PERMISSIONS),
    "MANAGER": {"VIEW_DASHBOARD", "VIEW_USERS", "EDIT_USER", "UPDATE_OWN_PROFILE"},
    "EMPLOYEE": {"VIEW_DASHBOARD", "UPDATE_OWN_PROFILE"},
}

DEMO_USERS = [
    ("Admin", "prathamaiyappacv@gmail.com", "Pratham@172k3", "ADMIN", "+15550000001"),
    ("Manager", "manager@iamdemo.com", "Manager@123", "MANAGER", "+15550000002"),
    ("Employee", "employee@iamdemo.com", "Employee@123", "EMPLOYEE", "+15550000003"),
]

PROJECTS = [
    {
        "project_id": "proj_translatrix_001",
        "project_name": "Translatrix",
        "description": "AI-powered translation platform",
        "status": "active",
    },
    {
        "project_id": "proj_orbisporte_001",
        "project_name": "Orbisporte",
        "description": "Sports event ticketing and management platform",
        "status": "active",
    },
    {
        "project_id": "proj_spectracortex_001",
        "project_name": "Spectra Cortex",
        "description": "AI analytics and decision intelligence platform",
        "status": "active",
    },
    {
        "project_id": "proj_spectrafacevoice_001",
        "project_name": "Spectra Face Voice",
        "description": "Biometric authentication via facial and voice recognition",
        "status": "active",
    },
    {
        "project_id": "proj_urai_001",
        "project_name": "URAI-Unified Responsible AI",
        "description": "Governance platform for responsible AI development and deployment",
        "status": "active",
    },
]


def seed() -> None:
    db: Session = SessionLocal()
    try:
        _seed_permissions(db)
        db.commit()
        _seed_roles(db)
        _seed_users(db)
        _seed_projects(db)
        db.commit()
    finally:
        db.close()


def _seed_permissions(db: Session) -> None:
    existing = {p.permission_name for p in db.query(Permission).all()}
    for name in ALL_PERMISSIONS:
        if name not in existing:
            db.add(Permission(permission_name=name))


def _seed_roles(db: Session) -> None:
    perms = {p.permission_name: p for p in db.query(Permission).all()}
    for role_name, names in ROLE_PERMISSIONS.items():
        role = db.query(Role).filter(Role.role_name == role_name).first()
        if not role:
            role = Role(role_name=role_name)
            db.add(role)
            db.flush()
        role.permissions = [perms[name] for name in names if name in perms]


def _seed_users(db: Session) -> None:
    roles = {r.role_name: r for r in db.query(Role).all()}
    for name, email, password, role_name, phone in DEMO_USERS:
        exists = db.query(User).filter(User.email == email).first()
        if not exists:
            user = User(
                name=name,
                email=email,
                phone=phone,
                password=hash_password(password),
                enabled=True,
                role=roles[role_name],
            )
            db.add(user)
            continue
        if not exists.phone:
            exists.phone = phone
        if exists.role_id != roles[role_name].id:
            exists.role = roles[role_name]


def _seed_projects(db: Session) -> None:
    """Register monitored projects. The ingestion key is read from the
    environment, hashed, and stored — the plaintext key is never persisted."""
    key = settings.translatrix_ingestion_key.strip() if settings.translatrix_ingestion_key else ""
    for spec in PROJECTS:
        project = db.query(Project).filter(Project.project_id == spec["project_id"]).first()
        if not project:
            project = Project(
                project_id=spec["project_id"],
                project_name=spec["project_name"],
                description=spec["description"],
                status=spec["status"],
            )
            db.add(project)
        else:
            project.project_name = spec["project_name"]
            project.description = spec["description"]
            project.status = spec["status"]
        if key:
            project.ingestion_key_hash = hash_secret(key)
