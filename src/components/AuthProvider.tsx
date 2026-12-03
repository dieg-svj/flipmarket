"use client";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "@/lib/data";
import type { Profile } from "@/lib/types";

interface AuthCtx {
  user: Profile | null;
  loading: boolean;
  favorites: Set<string>;
  refresh: () => Promise<void>;
  toggleFavorite: (id: string) => Promise<boolean | null>;
}
const Ctx = createContext<AuthCtx>({ user: null, loading: true, favorites: new Set(), refresh: async () => {}, toggleFavorite: async () => null });
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());

  const refresh = useCallback(async () => {
    try {
      const p = await api.getProfile();
      setUser(p);
      setFavorites(new Set(p ? await api.listFavoriteIds() : []));
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    return api.onAuthChange(() => refresh());
  }, [refresh]);

  const toggleFavorite = useCallback(async (id: string) => {
    if (!user) return null;
    const on = await api.toggleFavorite(id);
    setFavorites((s) => {
      const n = new Set(s);
      on ? n.add(id) : n.delete(id);
      return n;
    });
    return on;
  }, [user]);

  return <Ctx.Provider value={{ user, loading, favorites, refresh, toggleFavorite }}>{children}</Ctx.Provider>;
}
