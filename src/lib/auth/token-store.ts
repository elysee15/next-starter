import type { ClientSession } from "./session-schema";

// The access token lives in this module variable only: never persisted (spec D22, lint rule 7).
let session: ClientSession | null = null;
const listeners = new Set<() => void>();

const notify = () => listeners.forEach((listener) => listener());

export const getSession = (): ClientSession | null => session;

export const getAccessToken = (): string | null => session?.accessToken ?? null;

export function setSession(next: ClientSession): void {
  session = next;
  notify();
}

export function clearSession(): void {
  session = null;
  notify();
}

// Compatible with useSyncExternalStore.
export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
