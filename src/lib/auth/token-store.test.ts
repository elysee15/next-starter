import { afterEach, describe, expect, it, vi } from "vitest";
import type { ClientSession } from "./session-schema";
import { clearSession, getAccessToken, getSession, setSession, subscribe } from "./token-store";

const session: ClientSession = {
  accessToken: "t1",
  expiresAt: 1_000,
  user: { id: "u1", displayName: "Demo", email: "demo@example.com" },
};

afterEach(() => {
  clearSession();
});

describe("token-store", () => {
  it("stores the session in memory", () => {
    setSession(session);
    expect(getSession()).toEqual(session);
    expect(getAccessToken()).toBe("t1");
  });

  it("clears the session", () => {
    setSession(session);
    clearSession();
    expect(getSession()).toBeNull();
    expect(getAccessToken()).toBeNull();
  });

  it("notifies subscribers on set and clear, until they unsubscribe", () => {
    const listener = vi.fn();
    const unsubscribe = subscribe(listener);
    setSession(session);
    clearSession();
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
    setSession(session);
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
