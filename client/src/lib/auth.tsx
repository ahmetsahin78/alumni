"use client";

/**
 * Oturum yönetimi (client tarafı).
 *
 *   login/register  -> sunucu { token, user } döner -> localStorage'a yazılır
 *   her istek       -> api.ts token'ı "Authorization: Bearer" başlığına ekler
 *   sayfa açılışı   -> GET /auth/me ile token doğrulanır, rol sunucudan tazelenir
 *   logout          -> POST /auth/logout (sunucu token'ı iptal eder) + localStorage temizlenir
 *   401 cevabı      -> oturum düşer (süresi dolmuş / iptal edilmiş token)
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";

export type Role = "STUDENT" | "ALUMNI" | "FACULTY" | "ADMIN";

export interface SessionUser {
  id: string;
  email: string;
  name: string | null;
  role: Role;
  isVerified: boolean;
  department?: string | null;
  graduationYear?: number | null;
  company?: string | null;
  avatarUrl?: string | null;
  profile?: { firstName: string; lastName: string; headline?: string | null } | null;
}

export const ROLE_LABEL: Record<Role, string> = {
  STUDENT: "Öğrenci",
  ALUMNI: "Mezun",
  FACULTY: "Akademisyen",
  ADMIN: "Yönetici",
};

const TOKEN_KEY = "alumni_token";
const USER_KEY = "alumni_user";

interface AuthState {
  user: SessionUser | null;
  /** İlk açılışta /auth/me cevabı gelene kadar true */
  loading: boolean;
  signIn: (token: string, user: SessionUser) => void;
  signOut: (redirectTo?: string) => Promise<void>;
  refresh: () => Promise<void>;
  hasRole: (...roles: Role[]) => boolean;
}

const AuthContext = createContext<AuthState | null>(null);

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function clearStorage() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    /* yoksay */
  }
}

export function displayName(user: Pick<SessionUser, "name" | "email" | "profile">): string {
  if (user.profile?.firstName) return `${user.profile.firstName} ${user.profile.lastName}`.trim();
  return user.name || user.email;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!readStorage(TOKEN_KEY)) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await api.get("/auth/me");
      setUser(res.data.data);
      localStorage.setItem(USER_KEY, JSON.stringify(res.data.data));
    } catch (err: any) {
      // Sunucu kapalıysa son bilinen kullanıcıyla devam et; 401 ise oturumu düşür.
      if (err?.response?.status === 401) {
        clearStorage();
        setUser(null);
      } else {
        const cached = readStorage(USER_KEY);
        setUser(cached ? JSON.parse(cached) : null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    // Başka bir sekmede giriş/çıkış yapılırsa bu sekme de güncellensin
    const onStorage = (e: StorageEvent) => {
      if (e.key === TOKEN_KEY) refresh();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [refresh]);

  const signIn = useCallback((token: string, next: SessionUser) => {
    try {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(next));
    } catch {
      /* yoksay */
    }
    setUser(next);
  }, []);

  const signOut = useCallback(async (redirectTo?: string) => {
    try {
      await api.post("/auth/logout");
    } catch {
      /* sunucuya ulaşılamasa da yerel oturum kapanır */
    }
    clearStorage();
    if (redirectTo) {
      // Tam sayfa geçişi: korunan sayfanın "giriş yap" yönlendirmesiyle yarışmaz
      window.location.assign(redirectTo);
      return;
    }
    setUser(null);
  }, []);

  const hasRole = useCallback((...roles: Role[]) => Boolean(user && roles.includes(user.role)), [user]);

  const value = useMemo(
    () => ({ user, loading, signIn, signOut, refresh, hasRole }),
    [user, loading, signIn, signOut, refresh, hasRole]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth, AuthProvider içinde kullanılmalı.");
  return ctx;
}

/**
 * Ziyaretçi mi? Sunucu çıktısı ziyaretçiye göredir; açılıştan sonra hâlâ "loading" ise
 * kayıtlı bir token doğrulanıyordur, yani ziyaretçi değildir.
 */
export function useIsGuest(): boolean {
  const { user, loading } = useAuth();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return !user && (!loading || !mounted);
}

/** Rol bazlı ana sayfa: giriş ve kayıttan sonra kullanıcı buraya gider. */
export function homeFor(role: Role): string {
  return role === "ADMIN" ? "/admin" : "/me";
}
