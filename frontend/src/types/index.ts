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

// ------------------------------------------------------------------
// Project monitoring / event ingestion
// ------------------------------------------------------------------
export interface ProjectStats {
  totalUsers: number;
  activeUsers: number;
  totalEvents: number;
  successfulEvents: number;
  failedEvents: number;
  successRate: number;
}

export interface Project {
  projectId: string;
  projectName: string;
  description?: string;
  status: string;
  createdAt: string;
  lastActivity?: string;
  stats: ProjectStats;
}

export interface ProjectEvent {
  id: number;
  eventId?: string;
  projectId: string;
  userId?: string;
  userName?: string;
  userEmail?: string;
  eventType: string;
  status: string;
  ipAddress?: string;
  timestamp: string;
  requestId?: string;
  traceId?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface ProjectUser {
  userId?: string;
  userName?: string;
  userEmail?: string;
  lastActivity?: string;
  totalEvents: number;
  successfulEvents: number;
  failedEvents: number;
}

export interface EventCount {
  date: string;
  count: number;
}

export interface ProjectAnalytics {
  totalUsers: number;
  activeUsers: number;
  totalEvents: number;
  successfulEvents: number;
  failedEvents: number;
  successRate: number;
  failureRate: number;
  eventsOverTime: EventCount[];
  recentActivity: ProjectEvent[];
  recentFailures: ProjectEvent[];
  recentSuccesses: ProjectEvent[];
  lastActivity?: string;
}
