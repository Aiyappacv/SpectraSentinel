export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string;
  role: string;
  permissions: string[];
  enabled: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: number;
  user: string;
  action: string;
  ip: string;
  timestamp: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  user: User;
}

export interface LoginPending {
  email: string;
  message: string;
  otpExpiryMinutes: number;
}

export interface MessageResponse {
  message: string;
}

export interface DashboardStats {
  totalUsers: number;
  loggedInUsers: number;
  admins: number;
  managers: number;
  employees: number;
  recentLogins: AuditLog[];
  recentAuditLogs: AuditLog[];
}

export interface RoleInfo {
  id: number;
  role_name: string;
  permissions: string[];
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}
