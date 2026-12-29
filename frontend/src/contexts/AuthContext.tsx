import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  getMeApi,
  googleLoginApi,
  loginApi,
  registerApi,
} from '../api/auth.api';
import {
  AUTH_LOGOUT_EVENT,
  clearAuthTokens,
  setAuthTokens,
  TOKEN_STORAGE_KEYS,
} from '../api/client';
import { LoginPayload, RegisterPayload, UserProfile } from '../types/auth';

interface AuthContextValue {
  user: UserProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginPayload) => Promise<UserProfile>;
  register: (payload: RegisterPayload) => Promise<UserProfile>;
  loginWithGoogle: (idToken: string) => Promise<UserProfile>;
  logout: () => void;
  refreshUser: () => Promise<UserProfile | null>;
  setUserState: (user: UserProfile) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const logout = useCallback(() => {
    clearAuthTokens();
    setUser(null);
  }, []);

  const refreshUser = useCallback(async (): Promise<UserProfile | null> => {
    const hasToken =
      Boolean(localStorage.getItem(TOKEN_STORAGE_KEYS.accessToken)) ||
      Boolean(localStorage.getItem(TOKEN_STORAGE_KEYS.refreshToken));

    if (!hasToken) {
      setUser(null);
      return null;
    }

    try {
      const profile = await getMeApi();
      setUser(profile);
      return profile;
    } catch {
      clearAuthTokens();
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      try {
        await refreshUser();
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void bootstrap();

    const handleForcedLogout = () => {
      setUser(null);
    };
    window.addEventListener(AUTH_LOGOUT_EVENT, handleForcedLogout);

    return () => {
      active = false;
      window.removeEventListener(AUTH_LOGOUT_EVENT, handleForcedLogout);
    };
  }, [refreshUser]);

  const login = useCallback(async (payload: LoginPayload): Promise<UserProfile> => {
    const result = await loginApi(payload);
    setAuthTokens(result.accessToken, result.refreshToken);
    setUser(result.user);
    return result.user;
  }, []);

  const register = useCallback(async (payload: RegisterPayload): Promise<UserProfile> => {
    const result = await registerApi(payload);
    setAuthTokens(result.accessToken, result.refreshToken);
    setUser(result.user);
    return result.user;
  }, []);

  const loginWithGoogle = useCallback(async (idToken: string): Promise<UserProfile> => {
    const result = await googleLoginApi(idToken);
    setAuthTokens(result.accessToken, result.refreshToken);
    setUser(result.user);
    return result.user;
  }, []);

  const setUserState = useCallback((nextUser: UserProfile) => {
    setUser(nextUser);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      login,
      register,
      loginWithGoogle,
      logout,
      refreshUser,
      setUserState,
    }),
    [user, isLoading, login, register, loginWithGoogle, logout, refreshUser, setUserState],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth phải được sử dụng bên trong AuthProvider');
  }
  return ctx;
}
