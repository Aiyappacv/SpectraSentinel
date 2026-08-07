import re
from typing import Generic, Optional, TypeVar

from pydantic import BaseModel, field_validator

EMAIL_REGEX = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
OTP_REGEX = re.compile(r"^[0-9]{6}$")

T = TypeVar("T")


# ------------------------------------------------------------------
# Generic response wrapper (matches the frontend ApiResponse<T> type)
# ------------------------------------------------------------------
class ApiResponse(BaseModel, Generic[T]):
    success: bool
    message: str
    data: Optional[T] = None


class MessageOut(BaseModel):
    message: str


# ------------------------------------------------------------------
# Request bodies
# ------------------------------------------------------------------
class RegisterRequest(BaseModel):
    name: str
    email: str
    password: str
    phone: Optional[str] = None

    @field_validator("email")
    @classmethod
    def check_email(cls, value: str) -> str:
        if not EMAIL_REGEX.match(value):
            raise ValueError("Please provide a valid email address")
        return value

    @field_validator("password")
    @classmethod
    def check_password(cls, value: str) -> str:
        if len(value) < 8:
            raise ValueError("Password must be at least 8 characters")
        return value


class LoginRequest(BaseModel):
    email: str
    password: str
    rememberMe: bool = False


class OtpVerifyRequest(BaseModel):
    email: str
    otp: str

    @field_validator("otp")
    @classmethod
    def check_otp(cls, value: str) -> str:
        if not OTP_REGEX.match(value):
            raise ValueError("OTP must be a 6-digit code")
        return value


class RefreshTokenRequest(BaseModel):
    refreshToken: str


class ForgotPasswordRequest(BaseModel):
    email: str


class ResetPasswordRequest(BaseModel):
    email: str
    otp: str
    newPassword: str

    @field_validator("otp")
    @classmethod
    def check_otp(cls, value: str) -> str:
        if not OTP_REGEX.match(value):
            raise ValueError("OTP must be a 6-digit code")
        return value

    @field_validator("newPassword")
    @classmethod
    def check_password(cls, value: str) -> str:
        if len(value) < 8:
            raise ValueError("Password must be at least 8 characters")
        return value


class ResendOtpRequest(BaseModel):
    email: str


class CreateUserRequest(BaseModel):
    name: str
    email: str
    password: str
    role: Optional[str] = None
    phone: Optional[str] = None

    @field_validator("email")
    @classmethod
    def check_email(cls, value: str) -> str:
        if not EMAIL_REGEX.match(value):
            raise ValueError("Please provide a valid email address")
        return value


class UpdateUserRequest(BaseModel):
    name: str
    email: str
    enabled: bool = True
    role: Optional[str] = None
    phone: Optional[str] = None


class UpdateProfileRequest(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    currentPassword: Optional[str] = None
    newPassword: Optional[str] = None


# ------------------------------------------------------------------
# Response bodies
# ------------------------------------------------------------------
class UserOut(BaseModel):
    id: int
    name: str
    email: str
    phone: Optional[str] = None
    role: Optional[str] = None
    permissions: list[str] = []
    enabled: bool
    created_at: Optional[str] = None


class AuditLogOut(BaseModel):
    id: int
    user: str
    action: str
    ip: Optional[str] = None
    timestamp: str


class RoleOut(BaseModel):
    id: int
    role_name: str
    permissions: list[str] = []


class LoginPendingOut(BaseModel):
    email: str
    message: str
    otpExpiryMinutes: int


class LoginOut(BaseModel):
    accessToken: str
    refreshToken: str
    tokenType: str = "Bearer"
    expiresIn: int
    user: UserOut


class PageOut(BaseModel, Generic[T]):
    content: list[T]
    totalElements: int
    totalPages: int
    number: int
    size: int


class DashboardStatsOut(BaseModel):
    totalUsers: int
    loggedInUsers: int
    admins: int
    managers: int
    employees: int
    recentLogins: list[AuditLogOut]
    recentAuditLogs: list[AuditLogOut]
