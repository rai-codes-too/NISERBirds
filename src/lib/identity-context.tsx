"use client";
import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  generateToken,
  saveIdentityToStorage,
  loadIdentityFromStorage,
  clearIdentityFromStorage,
} from "@/lib/identity";
import type { User } from "@/types";

type IdentityState = {
  user: User | null;
  token: string | null;
  loading: boolean;
  error: string | null;
  restoreIdentity: (token: string) => Promise<boolean>;
  newIdentity: () => Promise<void>;
  logout: () => void;
};

const IdentityContext = createContext<IdentityState>({
  user: null,
  token: null,
  loading: true,
  error: null,
  restoreIdentity: async () => false,
  newIdentity: async () => {},
  logout: () => {},
});

export function IdentityProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const authenticate = useCallback(async (tok: string) => {
    const res = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: tok }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? "Auth failed");
    return data.user as User;
  }, []);

  // On mount: auto-login from storage or create new identity
  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const stored = loadIdentityFromStorage();
        if (stored) {
          const u = await authenticate(stored.token);
          setUser(u);
          setToken(stored.token);
          saveIdentityToStorage(stored.token, u.id, u.username);
        } else {
          const tok = await generateToken();
          const u = await authenticate(tok);
          setUser(u);
          setToken(tok);
          saveIdentityToStorage(tok, u.id, u.username);
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to initialize identity");
      } finally {
        setLoading(false);
      }
    })();
  }, [authenticate]);

  const restoreIdentity = useCallback(async (tok: string): Promise<boolean> => {
    setError(null);
    try {
      const u = await authenticate(tok);
      setUser(u);
      setToken(tok);
      saveIdentityToStorage(tok, u.id, u.username);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to restore identity");
      return false;
    }
  }, [authenticate]);

  const newIdentity = useCallback(async () => {
    setLoading(true);
    try {
      clearIdentityFromStorage();
      const tok = await generateToken();
      const u = await authenticate(tok);
      setUser(u);
      setToken(tok);
      saveIdentityToStorage(tok, u.id, u.username);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create identity");
    } finally {
      setLoading(false);
    }
  }, [authenticate]);

  const logout = useCallback(() => {
    clearIdentityFromStorage();
    setUser(null);
    setToken(null);
  }, []);

  return (
    <IdentityContext.Provider value={{ user, token, loading, error, restoreIdentity, newIdentity, logout }}>
      {children}
    </IdentityContext.Provider>
  );
}

export function useIdentity() {
  return useContext(IdentityContext);
}
