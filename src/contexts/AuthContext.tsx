import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { authService } from '../services';
import { env } from '../config/env';
import { setAccessToken } from '../services/real/http';
import type { ActionKey, ModuleKey } from '../types/permissions';
import type { AuthUser, SignupPayload, ProfileUpdatePayload } from '../services/auth-types';

interface AuthContextValue {
  user: AuthUser | null;
  role: string;
  permissions: Record<string, string[]>;
  isAuthenticated: boolean;
  loading: boolean;
  sessionExpired: boolean;
  can: (module: ModuleKey, action?: ActionKey) => boolean;
  login: (identifier: string, password: string, remember: boolean) => Promise<void>;
  signup: (payload: SignupPayload) => Promise<void>;
  updateProfile: (payload: ProfileUpdatePayload) => Promise<void>;
  logout: () => Promise<void>;
  previewRole: (role: string) => void;
  expireSession: () => void;
  restoreSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [previewedRole, setPreviewedRole] = useState<string | null>(null);
  const idleTimer = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const me = await authService.refresh();
        if (!cancelled) setUser(me);
      } catch {
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const role = previewedRole ?? user?.role ?? 'Cashier';
  const permissions = useMemo(() => user?.permissions ?? {}, [user]);

  const can = useCallback(
    (module: ModuleKey, action: ActionKey = 'view'): boolean => {
      const actions = permissions[module];
      return Boolean(actions?.includes(action));
    },
    [permissions]
  );

  const login = useCallback(
    async (identifier: string, password: string, remember: boolean) => {
      const me = await authService.login({ identifier, password, remember });
      setUser(me);
      setSessionExpired(false);
    },
    []
  );

  const signup = useCallback(async (payload: SignupPayload) => {
    const me = await authService.signup(payload);
    setUser(me);
    setSessionExpired(false);
  }, []);

  const updateProfile = useCallback(async (payload: ProfileUpdatePayload) => {
    const me = await authService.updateProfile(payload);
    setUser(me);
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setAccessToken(null);
    setUser(null);
    setPreviewedRole(null);
  }, []);

  const expireSession = useCallback(() => setSessionExpired(true), []);

  const restoreSession = useCallback(async () => {
    try {
      const me = await authService.refresh();
      setUser(me);
      setSessionExpired(false);
    } catch {
      setUser(null);
    }
  }, []);

  const previewRole = useCallback((next: string) => {
    if (env.useMock) setPreviewedRole(next);
  }, []);

  useEffect(() => {
    if (!user) return undefined;
    const timeoutMs = env.inactiveLogoutMinutes * 60 * 1000;
    const reset = () => {
      if (idleTimer.current) window.clearTimeout(idleTimer.current);
      idleTimer.current = window.setTimeout(
        () => setSessionExpired(true),
        timeoutMs
      );
    };
    const events: Array<keyof WindowEventMap> = [
      'mousedown',
      'keydown',
      'touchstart',
      'scroll',
    ];
    events.forEach((name) => window.addEventListener(name, reset));
    reset();
    return () => {
      events.forEach((name) => window.removeEventListener(name, reset));
      if (idleTimer.current) window.clearTimeout(idleTimer.current);
    };
  }, [user]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      role,
      permissions,
      isAuthenticated: Boolean(user),
      loading,
      sessionExpired,
      can,
      login,
      signup,
      updateProfile,
      logout,
      previewRole,
      expireSession,
      restoreSession,
    }),
    [
      user,
      role,
      permissions,
      loading,
      sessionExpired,
      can,
      login,
      signup,
      updateProfile,
      logout,
      previewRole,
      expireSession,
      restoreSession,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}