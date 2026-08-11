import { api } from './client';
import { Page, Project, ProjectAnalytics, ProjectEvent, ProjectUser } from '../types';

export interface ProjectEventsQuery {
  user?: string;
  eventType?: string;
  status?: string;
  from?: string;
  to?: string;
  page?: number;
  size?: number;
  sortBy?: string;
  sortDir?: string;
}

export const projectsApi = {
  list: () => api.get<Project[]>('/projects'),

  get: (projectId: string) => api.get<Project>(`/projects/${projectId}`),

  events: (projectId: string, params: ProjectEventsQuery) =>
    api.get<Page<ProjectEvent>>(`/projects/${projectId}/events`, { params }),

  exportEvents: (projectId: string) =>
    api.get<Blob>(`/projects/${projectId}/events/export`, { responseType: 'blob' }),

  users: (projectId: string) => api.get<ProjectUser[]>(`/projects/${projectId}/users`),

  analytics: (projectId: string) => api.get<ProjectAnalytics>(`/projects/${projectId}/analytics`)
};
