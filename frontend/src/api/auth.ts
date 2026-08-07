import { api } from './client';
import { ApiResponse, LoginPending, LoginResponse, MessageResponse } from '../types';

export const authApi = {
  register: (data: { name: string; email: string; password: string; phone?: string }) =>
    api.post<ApiResponse<MessageResponse>>('/auth/register', data),

  login: (data: { email: string; password: string; rememberMe: boolean }) =>
    api.post<ApiResponse<LoginPending>>('/auth/login', data),

  verifyOtp: (data: { email: string; otp: string }) =>
    api.post<ApiResponse<LoginResponse>>('/auth/verify-otp', data),

  resendOtp: (email: string) =>
    api.post<ApiResponse<LoginPending>>('/auth/resend-otp', { email }),

  logout: (refreshToken: string) =>
    api.post<ApiResponse<MessageResponse>>('/auth/logout', { refreshToken }),

  forgotPassword: (email: string) =>
    api.post<ApiResponse<MessageResponse>>('/auth/forgot-password', { email }),

  resetPassword: (data: { email: string; otp: string; newPassword: string }) =>
    api.post<ApiResponse<MessageResponse>>('/auth/reset-password', data)
};
