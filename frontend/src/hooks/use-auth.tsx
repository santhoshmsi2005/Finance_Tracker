"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { authApi, settingsApi } from "@/lib/api/endpoints";
import type { ThemePreference, UserProfile } from "@/types/api";

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  resolvedTheme: "light" | "dark";
  refreshUser: () => Promise<UserProfile | null>;
  login: (email: string, password: string) => Promise<UserProfile>;
  register: (name: string, email: string, password: string) => Promise<UserProfile>;
  logout: () => Promise<void>;
  updatePreferences: (patch: {
    name?: string;
    currency?: string;
    theme?: ThemePreference;
  }) => Promise<UserProfile>;
  toggleQuickTheme: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [localTheme, setLocalTheme] = useState<ThemePreference>("SYSTEM");
  const [systemDark, setSystemDark] = useState(false);

  const activeTheme = user?.theme ?? localTheme;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => setSystemDark(mq.matches);
    const id = window.requestAnimationFrame(update);
    mq.addEventListener("change", update);
    return () => {
      window.cancelAnimationFrame(id);
      mq.removeEventListener("change", update);
    };
  }, []);

  const resolvedTheme = useMemo<"light" | "dark">(() => {
    if (activeTheme === "DARK") return "dark";
    if (activeTheme === "LIGHT") return "light";
    return systemDark ? "dark" : "light";
  }, [activeTheme, systemDark]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", resolvedTheme === "dark");
  }, [resolvedTheme]);

  const refreshUser = useCallback(async () => {
    try {
      const res = await authApi.me();
      setUser(res.data);
      return res.data;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    authApi
      .me()
      .then((res) => {
        if (active) setUser(res.data);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await authApi.login({ email, password });
    setUser(res.data);
    return res.data;
  }, []);

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const res = await authApi.register({ name, email, password });
      setUser(res.data);
      return res.data;
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
    }
  }, []);

  const updatePreferences = useCallback(
    async (patch: {
      name?: string;
      currency?: string;
      theme?: ThemePreference;
    }) => {
      const res = await settingsApi.update(patch);
      setUser(res.data);
      return res.data;
    },
    []
  );

  const toggleQuickTheme = useCallback(async () => {
    const nextTheme: ThemePreference =
      resolvedTheme === "dark" ? "LIGHT" : "DARK";
    setLocalTheme(nextTheme);
    if (user) {
      await updatePreferences({ theme: nextTheme });
    }
  }, [resolvedTheme, updatePreferences, user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        resolvedTheme,
        refreshUser,
        login,
        register,
        logout,
        updatePreferences,
        toggleQuickTheme,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
