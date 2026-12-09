import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ApiService, loadToken, setUnauthorizedHandler } from "../services/ApiService";
import type { User } from "../types";

interface AuthState {
  user: User | null;
  /** False until the stored token has been checked, so the app does not flash the login screen. */
  ready: boolean;
  login: (input: { email: string; password: string }) => Promise<void>;
  register: (input: { email: string; password: string; displayName: string }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null));
    (async () => {
      try {
        if (await loadToken()) setUser((await ApiService.me()).user);
      } catch {
        // No connection or an expired token: show the login screen.
      } finally {
        setReady(true);
      }
    })();
  }, []);

  const login = useCallback(async (input: { email: string; password: string }) => setUser(await ApiService.login(input)), []);
  const register = useCallback(async (input: { email: string; password: string; displayName: string }) => setUser(await ApiService.register(input)), []);
  const logout = useCallback(async () => {
    // The local token is cleared even when the server cannot be reached.
    await ApiService.logout().catch(() => undefined);
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, ready, login, register, logout }), [user, ready, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
