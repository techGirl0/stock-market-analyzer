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

/**
 * The signed-in email, cached for the header account menu (SCRUM-141) and
 * backfilled from GET /api/v1/auth/me when missing (e.g. older sessions).
 */
const EMAIL_KEY = "wss_email";

function rememberEmail(email: string | null) {
  if (typeof window === "undefined") return;
  if (email) localStorage.setItem(EMAIL_KEY, email);
  else localStorage.removeItem(EMAIL_KEY);
}

interface AuthContextValue {
  isAuthenticated: boolean;
  /** Email of the signed-in user, or null if unknown (e.g. older sessions). */
  email: string | null;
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
  const [email, setEmail] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    tokenStore.load();
    const signedIn = !!tokenStore.getAccess();
    const cachedEmail = signedIn ? localStorage.getItem(EMAIL_KEY) : null;
    setIsAuthenticated(signedIn);
    setEmail(cachedEmail);
    setIsLoading(false);

    if (signedIn && !cachedEmail) {
      authApiClient
        .GET("/api/v1/auth/me")
        .then(({ data }) => {
          if (cancelled || !data?.email) return;
          rememberEmail(data.email);
          setEmail(data.email);
        })
        .catch(() => {});
    }

    function handleExpiry() {
      setIsAuthenticated(false);
      setEmail(null);
      rememberEmail(null);
      router.push("/login");
    }
    window.addEventListener(AUTH_EXPIRED_EVENT, handleExpiry);
    return () => {
      cancelled = true;
      window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpiry);
    };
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
      rememberEmail(email);
      setEmail(email);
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
      rememberEmail(email);
      setEmail(email);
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
    rememberEmail(null);
    setEmail(null);
    setIsAuthenticated(false);
    router.push("/login");
  }, [router]);

  const deleteAccount = useCallback(async (): Promise<string | null> => {
    const { error } = await authApiClient.DELETE("/api/v1/auth/me");
    if (error) return readableError(error, "Account deletion failed");
    tokenStore.clear();
    rememberEmail(null);
    setEmail(null);
    setIsAuthenticated(false);
    router.push("/login");
    return null;
  }, [router]);

  return (
    <AuthContext.Provider
      value={{ isAuthenticated, email, isLoading, login, register, logout, deleteAccount }}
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
