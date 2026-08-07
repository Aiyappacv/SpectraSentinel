import { api } from './client';
import { ApiResponse, Page, RoleInfo, User } from '../types';

export interface UserQuery {
  search?: string;
  page?: number;
  size?: number;
  sortBy?: string;
  sortDir?: string;
}

export const usersApi = {
  list: (params: UserQuery) => api.get<Page<User>>('/users', { params }),

  create: (data: { name: string; email: string; password: string; role: string; phone?: string }) =>
    api.post<ApiResponse<User>>('/users', data),

  update: (id: number, data: { name: string; email: string; enabled: boolean; role?: string; phone?: string }) =>
    api.put<ApiResponse<User>>(`/users/${id}`, data),

  remove: (id: number) => api.delete<ApiResponse<null>>(`/users/${id}`)
};

export const rolesApi = {
  list: () => api.get<RoleInfo[]>('/roles')
};
