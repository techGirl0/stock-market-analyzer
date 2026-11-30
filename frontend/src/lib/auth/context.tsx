"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { tokenStore } from "./tokenStore";
import { AUTH_EXPIRED_EVENT } from "./events";
import { apiClient } from "../api/client";
import { authApiClient } from "../api/authClient";
import { readableError } from "../api/errors";

interface AuthContextValue {
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<string | null>;
  register: (email: string, password: string) => Promise<string | null>;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    tokenStore.load();
    setIsAuthenticated(!!tokenStore.getAccess());
    setIsLoading(false);

    function handleExpiry() {
      setIsAuthenticated(false);
      router.push("/login");
    }
    window.addEventListener(AUTH_EXPIRED_EVENT, handleExpiry);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpiry);
  }, [router]);

  const login = useCallback(
    async (email: string, password: string): Promise<string | null> => {
      const { data, error } = await apiClient.POST("/api/v1/auth/login", {
        body: { email, password },
      });
      if (error || !data) {
        return readableError(error, "Login failed");
      }
      tokenStore.set(data.access_token, data.refresh_token);
      setIsAuthenticated(true);
      return null;
    },
    []
  );

  const register = useCallback(
    async (email: string, password: string): Promise<string | null> => {
      const { data, error } = await apiClient.POST("/api/v1/auth/register", {
        body: { email, password },
      });
      if (error || !data) {
        return readableError(error, "Registration failed");
      }
      tokenStore.set(data.access_token, data.refresh_token);
      setIsAuthenticated(true);
      return null;
    },
    []
  );

  const logout = useCallback(async () => {
    const rt = tokenStore.getRefresh();
    if (rt) {
      await authApiClient.POST("/api/v1/auth/logout", {
        body: { refresh_token: rt },
      });
    }
    tokenStore.clear();
    setIsAuthenticated(false);
    router.push("/login");
  }, [router]);

  const deleteAccount = useCallback(async (): Promise<string | null> => {
    const { error } = await authApiClient.DELETE("/api/v1/auth/me");
    if (error) return readableError(error, "Account deletion failed");
    tokenStore.clear();
    setIsAuthenticated(false);
    router.push("/login");
    return null;
  }, [router]);

  return (
    <AuthContext.Provider
      value={{ isAuthenticated, isLoading, login, register, logout, deleteAccount }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
