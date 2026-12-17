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
  timeout: 45000,
});

// 1. Request Interceptor: Tự động đính kèm JWT Access Token từ localStorage (và xóa header cũ nếu đã đăng xuất)
axiosClient.interceptors.request.use((config) => {
  const tokens = tokenStore.get();
  if (tokens?.accessToken) {
    config.headers.Authorization = `Bearer ${tokens.accessToken}`;
  } else if (config.headers) {
    config.headers.delete('Authorization');
  }
  return config;
});

type RetryableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
  _coldStartRetryCount?: number;
};

const COLD_START_RETRY_DELAYS_MS = [2000, 3500] as const;
const MAX_COLD_START_RETRIES = COLD_START_RETRY_DELAYS_MS.length;
const COLD_START_STATUS_CODES = new Set([408, 502, 503, 504]);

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
        { headers: { 'Content-Type': 'application/json' }, timeout: 30000 },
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

    // Tự động thử lại tối đa 2 lần (tổng thời gian chịu đựng ~140s) cho request GET không thuộc /auth/
    // khi gặp lỗi mạng/timeout hoặc 408/502/503/504 (Render Free cold start)
    const isGetRequest = (originalRequest?.method ?? 'get').toLowerCase() === 'get';
    const isAuthPath = /(?:^|\/)auth(?:\/|$)/.test(requestUrl);
    const abortSignal = originalRequest?.signal;
    const isCanceled =
      axios.isCancel(error) || error.code === 'ERR_CANCELED' || Boolean(abortSignal?.aborted);
    const isTransientColdStartError =
      !error.response ||
      error.code === 'ECONNABORTED' ||
      error.code === 'ERR_NETWORK' ||
      (typeof status === 'number' && COLD_START_STATUS_CODES.has(status));

    const retryCount = originalRequest?._coldStartRetryCount ?? 0;

    if (
      originalRequest &&
      isGetRequest &&
      !isAuthPath &&
      !isCanceled &&
      retryCount < MAX_COLD_START_RETRIES &&
      isTransientColdStartError
    ) {
      originalRequest._coldStartRetryCount = retryCount + 1;
      const delayMs = COLD_START_RETRY_DELAYS_MS[retryCount] ?? 3500;
      await new Promise<void>((resolve, reject) => {
        if (abortSignal?.aborted) {
          reject(error);
          return;
        }
        const onAbort = () => {
          window.clearTimeout(timer);
          reject(error);
        };
        const timer = window.setTimeout(() => {
          abortSignal?.removeEventListener?.('abort', onAbort);
          resolve();
        }, delayMs);
        abortSignal?.addEventListener?.('abort', onAbort, { once: true });
      });
      return axiosClient(originalRequest);
    }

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

