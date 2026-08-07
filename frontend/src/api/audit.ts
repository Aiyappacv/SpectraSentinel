import { api } from './client';
import { AuditLog } from '../types';

export const auditApi = {
  list: () => api.get<AuditLog[]>('/audit')
};
