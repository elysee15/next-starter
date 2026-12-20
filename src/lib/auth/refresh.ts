import { type ClientSession, clientSessionSchema } from "./session-schema";
import { clearSession, setSession } from "./token-store";

export class RefreshUnavailableError extends Error {
  constructor(options?: ErrorOptions) {
    super("Session refresh unavailable", options);
    this.name = "RefreshUnavailableError";
  }
}

const REFRESH_MARGIN_MS = 60_000;

export const msUntilRefresh = (expiresAt: number, now: number): number =>
  Math.max(0, expiresAt - REFRESH_MARGIN_MS - now);

async function doRefresh(): Promise<ClientSession | null> {
  let res: Response;
  try {
    res = await fetch("/api/auth/refresh", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
  } catch (error) {
    throw new RefreshUnavailableError({ cause: error });
  }
  if (res.status === 401) {
    clearSession();
    return null;
  }
  if (!res.ok) throw new RefreshUnavailableError();

  const parsed = clientSessionSchema.safeParse(await res.json().catch(() => undefined));
  if (!parsed.success) throw new RefreshUnavailableError({ cause: parsed.error });
  setSession(parsed.data);
  return parsed.data;
}

// Tabs share the refresh cookie: the Web Lock stops two tabs from rotating it at once.
async function withLock(): Promise<ClientSession | null> {
  const locks = typeof navigator === "undefined" ? undefined : navigator.locks;
  // shortcut: no Web Locks, per-tab dedupe only; acceptable for very old browsers
  if (!locks) return doRefresh();
  return await locks.request("auth-refresh", doRefresh);
}

let inFlight: Promise<ClientSession | null> | null = null;

export function refreshSession(): Promise<ClientSession | null> {
  inFlight ??= withLock().finally(() => {
    inFlight = null;
  });
  return inFlight;
}
