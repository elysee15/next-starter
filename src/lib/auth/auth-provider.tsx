"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { normalizeApiError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { msUntilRefresh, RefreshUnavailableError, refreshSession } from "./refresh";
import { type AuthUser, clientSessionSchema, type Credentials } from "./session-schema";
import { clearSession, getSession, setSession, subscribe } from "./token-store";

export type AuthStatus = "loading" | "authenticated" | "anonymous";

type AuthContextValue = {
  status: AuthStatus;
  user: AuthUser | null;
  login(input: Credentials): Promise<void>;
  logout(): Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);
const CHANNEL = "auth";

const postAuth = (path: string, body: unknown = {}) =>
  fetch(`/api/auth/${path}`, {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

// Best effort: the local session ends even if the server cannot be reached.
const logoutServer = () =>
  postAuth("logout").catch((error: unknown) =>
    logger.warn("logout request failed", { error: String(error) }),
  );

async function login(input: Credentials): Promise<void> {
  const res = await postAuth("login", input);
  const body: unknown = await res.json().catch(() => undefined);
  if (!res.ok) throw normalizeApiError(res.status, body);
  const parsed = clientSessionSchema.safeParse(body);
  if (!parsed.success) throw normalizeApiError(502, undefined);
  setSession(parsed.data);
}

async function logout(): Promise<void> {
  await logoutServer();
  clearSession();
  const channel = new BroadcastChannel(CHANNEL);
  channel.postMessage("logout");
  channel.close();
}

const getServerSession = () => null;

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const session = useSyncExternalStore(subscribe, getSession, getServerSession);
  const [ready, setReady] = useState(false);

  // Restore the session from the refresh cookie on mount.
  useEffect(() => {
    let active = true;
    refreshSession()
      .catch(async (error: unknown) => {
        if (!(error instanceof RefreshUnavailableError)) throw error;
        await logoutServer();
      })
      .finally(() => active && setReady(true));
    return () => {
      active = false;
    };
  }, []);

  // Refresh one minute before expiry; rescheduled for every new session.
  useEffect(() => {
    if (!session) return;
    const timer = setTimeout(
      () => {
        refreshSession().catch((error: unknown) =>
          logger.warn("scheduled refresh failed", { error: String(error) }),
        );
      },
      msUntilRefresh(session.expiresAt, Date.now()),
    );
    return () => clearTimeout(timer);
  }, [session]);

  // Never show one user's cached data to the next.
  useEffect(
    () =>
      subscribe(() => {
        if (!getSession()) queryClient.clear();
      }),
    [queryClient],
  );

  useEffect(() => {
    const channel = new BroadcastChannel(CHANNEL);
    channel.onmessage = (event) => {
      if (event.data === "logout") clearSession();
    };
    return () => channel.close();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status: session ? "authenticated" : ready ? "anonymous" : "loading",
      user: session?.user ?? null,
      login,
      logout,
    }),
    [session, ready],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside <AuthProvider>");
  return value;
}
