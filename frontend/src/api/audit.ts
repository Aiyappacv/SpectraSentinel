import { api } from './client';
import { AuditLog } from '../types';

export const auditApi = {
  list: () => api.get<AuditLog[]>('/audit'),
  exportExcel: () => api.get<Blob>('/audit/export', { responseType: 'blob' })
};
