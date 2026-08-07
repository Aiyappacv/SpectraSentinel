import { api } from './client';
import { ApiResponse, User } from '../types';

export const profileApi = {
  get: () => api.get<User>('/profile'),

  update: (data: {
    name?: string;
    email?: string;
    phone?: string;
    currentPassword?: string;
    newPassword?: string;
  }) => api.put<ApiResponse<User>>('/profile', data)
};
