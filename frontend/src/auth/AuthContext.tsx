import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { authApi, tokenStore, type AuthResponse, type UserDto } from '../api/client';

interface AuthContextValue {
  user: UserDto | null;
  loading: boolean;
  setSession: (r: AuthResponse) => void;
  updateUser: (u: UserDto) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserDto | null>(null);
  const [loading, setLoading] = useState<boolean>(() => tokenStore.get() !== null);

  useEffect(() => {
    if (!tokenStore.get()) return;
    authApi
      .me()
      .then(setUser)
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false));
  }, []);

  const setSession = useCallback((r: AuthResponse) => {
    tokenStore.set(r.accessToken, r.refreshToken);
    setUser(r.user);
  }, []);

  const updateUser = useCallback((u: UserDto) => {
    setUser(u);
  }, []);

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  return <AuthContext.Provider value={{ user, loading, setSession, updateUser, logout }}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth phải được dùng trong AuthProvider');
  return ctx;
}

