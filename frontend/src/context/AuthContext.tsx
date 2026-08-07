import { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from 'react';
import { authApi } from '../api/auth';
import { clearTokens, getAccessToken, setTokens } from '../api/client';
import { profileApi } from '../api/profile';
import { LoginPending, User } from '../types';

const USER_KEY = 'iam_user';
const OTP_EMAIL_KEY = 'iam_otp_email';
const REMEMBER_KEY = 'iam_remember';

interface AuthContextType {
  user: User | null;
  token: string | null;
  otpEmail: string | null;
  rememberMe: boolean;
  login: (email: string, password: string, rememberMe: boolean) => Promise<LoginPending>;
  verifyOtp: (otp: string) => Promise<void>;
  resendOtp: () => Promise<void>;
  register: (name: string, email: string, password: string, phone?: string) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: User) => void;
  refreshUser: () => Promise<void>;
  hasPermission: (permission: string) => boolean;
  hasRole: (role: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function readStoredUser(): User | null {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(readStoredUser);
  const [otpEmail, setOtpEmail] = useState<string | null>(() => localStorage.getItem(OTP_EMAIL_KEY));
  const [rememberMe, setRememberMe] = useState<boolean>(() => localStorage.getItem(REMEMBER_KEY) === 'true');

  const token = useMemo(() => getAccessToken(), []);

  const login = useCallback(async (email: string, password: string, remember: boolean) => {
    const { data } = await authApi.login({ email, password, rememberMe: remember });
    localStorage.setItem(OTP_EMAIL_KEY, email);
    localStorage.setItem(REMEMBER_KEY, String(remember));
    setOtpEmail(email);
    setRememberMe(remember);
    return data.data;
  }, []);

  const verifyOtp = useCallback(async (otp: string) => {
    const email = localStorage.getItem(OTP_EMAIL_KEY);
    if (!email) throw new Error('No pending login. Please login again.');
    const { data } = await authApi.verifyOtp({ email, otp });
    setTokens(data.data.accessToken, data.data.refreshToken);
    localStorage.setItem(USER_KEY, JSON.stringify(data.data.user));
    localStorage.removeItem(OTP_EMAIL_KEY);
    setOtpEmail(null);
    setUserState(data.data.user);
  }, []);

  const resendOtp = useCallback(async () => {
    const email = localStorage.getItem(OTP_EMAIL_KEY);
    if (!email) throw new Error('No pending login. Please login again.');
    await authApi.resendOtp(email);
  }, []);

  const register = useCallback(async (name: string, email: string, password: string, phone?: string) => {
    await authApi.register({ name, email, password, phone });
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = localStorage.getItem('iam_refresh_token');
    try {
      if (refreshToken) await authApi.logout(refreshToken);
    } finally {
      clearTokens();
      setUserState(null);
      setOtpEmail(null);
    }
  }, []);

  const setUser = useCallback((nextUser: User) => {
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    setUserState(nextUser);
  }, []);

  // Re-fetch the user from the server so role/permission changes made by an
  // ADMIN (e.g. promoting a user) take effect in the UI without a re-login.
  const refreshUser = useCallback(async () => {
    try {
      const { data } = await profileApi.get();
      localStorage.setItem(USER_KEY, JSON.stringify(data));
      setUserState(data);
    } catch {
      // 401/403 are handled by the axios interceptor (auto logout / redirect)
    }
  }, []);

  useEffect(() => {
    if (getAccessToken()) {
      refreshUser();
    }
  }, [refreshUser]);

  const hasPermission = useCallback(
    (permission: string) => (user?.permissions ?? []).includes(permission),
    [user]
  );

  const hasRole = useCallback((role: string) => user?.role === role, [user]);

  const value = useMemo(
    () => ({
      user,
      token,
      otpEmail,
      rememberMe,
      login,
      verifyOtp,
      resendOtp,
      register,
      logout,
      setUser,
      refreshUser,
      hasPermission,
      hasRole
    }),
    [user, token, otpEmail, rememberMe, login, verifyOtp, resendOtp, register, logout, setUser, refreshUser, hasPermission, hasRole]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
