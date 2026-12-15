import axios, { type InternalAxiosRequestConfig } from 'axios';

const TOKEN_KEY = 'culinova.tokens';

export const AUTH_EXPIRED_EVENT = 'culinova:auth-expired';
export const SESSION_REFRESHED_EVENT = 'culinova:session-refreshed';

export interface StoredTokens {
  accessToken: string;
  refreshToken: string;
}

export interface RefreshAuthPayload {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds?: number;
  user?: {
    id: number;
    email: string;
    fullName: string;
    avatarUrl?: string | null;
    authProvider?: 'LOCAL' | 'GOOGLE' | 'BOTH';
    role: 'USER' | 'ADMIN';
    preferredCurrency: string;
  };
}

function normalizeBaseUrl(raw?: string): string {
  const value = raw?.trim();
  const base = value && value.length > 0 ? value : 'http://localhost:8080/api/v1';
  return base.replace(/\/+$/, '');
}

/**
 * URL gốc Backend API:
 * - Đọc từ `import.meta.env.VITE_API_BASE_URL` (VD: https://culinova-backend.onrender.com/api/v1)
 * - Mặc định fallback về `http://localhost:8080/api/v1` khi chạy local chưa đặt biến môi trường
 */
export const API_BASE_URL = normalizeBaseUrl(import.meta.env.VITE_API_BASE_URL);

export const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL ?? '').trim().replace(/\/+$/, '');
export const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();
export const GOOGLE_CLIENT_ID_ENV = (import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '').trim();

export const tokenStore = {
  get: (): StoredTokens | null => {
    try {
      const raw = localStorage.getItem(TOKEN_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<StoredTokens>;
      if (!parsed.accessToken) return null;
      return {
        accessToken: parsed.accessToken,
        refreshToken: parsed.refreshToken ?? '',
      };
    } catch {
      return null;
    }
  },
  set: (accessToken: string, refreshToken: string) =>
    localStorage.setItem(TOKEN_KEY, JSON.stringify({ accessToken, refreshToken })),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/** Trả về trang mặc định sau đăng nhập theo đúng phân quyền. */
export function getHomeRouteForRole(role?: 'USER' | 'ADMIN' | string | null): string {
  return role === 'ADMIN' ? '/admin/dashboard' : '/';
}

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 20000,
});

// 1. Request Interceptor: Tự động đính kèm JWT Access Token từ localStorage
axiosClient.interceptors.request.use((config) => {
  const tokens = tokenStore.get();
  if (tokens?.accessToken) {
    config.headers.Authorization = `Bearer ${tokens.accessToken}`;
  }
  return config;
});

type RetryableRequestConfig = InternalAxiosRequestConfig & { _retry?: boolean };

const AUTH_BYPASS_PATHS = ['/auth/login', '/auth/register', '/auth/verify-otp', '/auth/resend-otp', '/auth/refresh', '/auth/google'];
const PUBLIC_AUTH_ROUTES = ['/login', '/register', '/verify-otp'];

let refreshInFlight: Promise<RefreshAuthPayload | null> | null = null;

async function refreshAccessToken(): Promise<RefreshAuthPayload | null> {
  const tokens = tokenStore.get();
  if (!tokens?.refreshToken) return null;

  if (!refreshInFlight) {
    refreshInFlight = axios
      .post<RefreshAuthPayload>(
        `${API_BASE_URL}/auth/refresh`,
        { refreshToken: tokens.refreshToken },
        { headers: { 'Content-Type': 'application/json' }, timeout: 15000 },
      )
      .then((res) => {
        const data = res.data;
        if (!data?.accessToken) return null;
        tokenStore.set(data.accessToken, data.refreshToken || tokens.refreshToken);
        window.dispatchEvent(new CustomEvent(SESSION_REFRESHED_EVENT, { detail: data }));
        return data;
      })
      .catch(() => null)
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

function redirectToLoginOnExpired() {
  tokenStore.clear();
  window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
  const currentPath = window.location.pathname;
  if (!PUBLIC_AUTH_ROUTES.includes(currentPath)) {
    window.location.assign('/login');
  }
}

// 2. Response Interceptor: Tự động refresh JWT khi gặp 401 hoặc điều hướng về /login
axiosClient.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error)) {
      return Promise.reject(error);
    }

    const status = error.response?.status;
    const originalRequest = error.config as RetryableRequestConfig | undefined;
    const requestUrl = originalRequest?.url ?? '';
    const isAuthEndpoint = AUTH_BYPASS_PATHS.some((path) => requestUrl.includes(path));

    if (status === 401 && originalRequest && !originalRequest._retry && !isAuthEndpoint) {
      const hadToken = tokenStore.get() !== null;
      if (hadToken) {
        originalRequest._retry = true;
        const refreshed = await refreshAccessToken();
        if (refreshed?.accessToken) {
          originalRequest.headers.Authorization = `Bearer ${refreshed.accessToken}`;
          return axiosClient(originalRequest);
        }
        redirectToLoginOnExpired();
      } else if (window.location.pathname.startsWith('/admin') || window.location.pathname === '/profile') {
        redirectToLoginOnExpired();
      }
    }

    return Promise.reject(error);
  },
);

export default axiosClient;

