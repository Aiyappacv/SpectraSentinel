import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { LoginResponse } from '../types';

const ACCESS_TOKEN_KEY = 'iam_access_token';
const REFRESH_TOKEN_KEY = 'iam_refresh_token';

export const getAccessToken = (): string | null => localStorage.getItem(ACCESS_TOKEN_KEY);
export const getRefreshToken = (): string | null => localStorage.getItem(REFRESH_TOKEN_KEY);

export const setTokens = (accessToken: string, refreshToken: string) => {
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
};

export const clearTokens = () => {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem('iam_user');
  localStorage.removeItem('iam_otp_email');
  localStorage.removeItem('iam_remember');
};

export const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

type QueueItem = {
  resolve: (token: string | null) => void;
  reject: (error: unknown) => void;
};

let isRefreshing = false;
let queue: QueueItem[] = [];

const processQueue = (token: string | null, error?: unknown) => {
  queue.forEach((item) => (token ? item.resolve(token) : item.reject(error)));
  queue = [];
};

const refreshAccessToken = async (): Promise<string | null> => {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;
  try {
    const { data } = await axios.post<{ data: LoginResponse }>('/api/auth/refresh', { refreshToken });
    setTokens(data.data.accessToken, data.data.refreshToken);
    return data.data.accessToken;
  } catch {
    return null;
  }
};

const AUTH_URLS = ['/auth/login', '/auth/refresh', '/auth/verify-otp', '/auth/register', '/auth/forgot-password', '/auth/reset-password', '/auth/resend-otp'];

const PUBLIC_PATHS = ['/login', '/register', '/forgot-password', '/verify-otp', '/unauthorized'];

const isPublicPage = (): boolean => {
  const { pathname } = window.location;
  return pathname === '/' || PUBLIC_PATHS.some((p) => pathname.startsWith(p));
};

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    const status = error.response?.status;

    if (status === 403 && original && !original.url?.startsWith('/auth/')) {
      window.location.href = '/unauthorized';
      return Promise.reject(error);
    }

    if (
      status === 401 &&
      original &&
      !original._retry &&
      !AUTH_URLS.some((u) => original.url?.startsWith(u))
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          queue.push({
            resolve: (token) => {
              if (token) {
                original.headers.Authorization = `Bearer ${token}`;
                original._retry = true;
                resolve(api(original));
              } else {
                reject(error);
              }
            },
            reject
          });
        });
      }

      original._retry = true;
      isRefreshing = true;
      const token = await refreshAccessToken();
      processQueue(token);
      isRefreshing = false;

      if (token) {
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      }

      clearTokens();
      if (!isPublicPage()) {
        window.location.href = '/login?expired=true';
      }
      return Promise.reject(error);
    }

    return Promise.reject(error);
  }
);

export const getErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; errors?: Record<string, string> } | undefined;
    if (data?.errors) {
      return Object.values(data.errors).join(', ');
    }
    if (data?.message) return data.message;
    if (error.code === 'ERR_NETWORK') return 'Cannot reach the server. Is the backend running?';
    return error.message;
  }
  return 'An unexpected error occurred';
};
