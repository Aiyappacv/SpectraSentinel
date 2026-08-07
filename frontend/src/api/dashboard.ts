import { api } from './client';
import { DashboardStats } from '../types';

export const dashboardApi = {
  stats: () => api.get<DashboardStats>('/dashboard/stats')
};
