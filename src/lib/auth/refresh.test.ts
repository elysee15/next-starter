import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { msUntilRefresh, RefreshUnavailableError, refreshSession } from "./refresh";
import { clearSession, getSession, setSession } from "./token-store";

const session = {
  accessToken: "t2",
  expiresAt: 1_000_000,
  user: { id: "u1", displayName: "Demo", email: "demo@example.com" },
};
const jsonResponse = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

let fetchMock: ReturnType<typeof vi.fn<typeof fetch>>;

beforeEach(() => {
  fetchMock = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("navigator", { locks: undefined });
});

afterEach(() => {
  vi.unstubAllGlobals();
  clearSession();
});

describe("refreshSession", () => {
  it("dedupes concurrent calls into one fetch and resolves the same session", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, session));
    const results = await Promise.all([refreshSession(), refreshSession(), refreshSession()]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(results).toEqual([session, session, session]);
    expect(getSession()).toEqual(session);

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("/api/auth/refresh");
    expect(init?.method).toBe("POST");
    expect(init?.credentials).toBe("same-origin");
    expect(new Headers(init?.headers).get("content-type")).toBe("application/json");
    expect(init?.body).toBe("{}");
  });

  it("runs inside the auth-refresh Web Lock when available", async () => {
    const request = vi.fn((_name: string, cb: () => Promise<unknown>) => cb());
    vi.stubGlobal("navigator", { locks: { request } });
    fetchMock.mockResolvedValue(jsonResponse(200, session));
    await expect(refreshSession()).resolves.toEqual(session);
    expect(request).toHaveBeenCalledWith("auth-refresh", expect.any(Function));
  });

  it("works without navigator.locks", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, session));
    await expect(refreshSession()).resolves.toEqual(session);
  });

  it("returns null and clears the store on 401", async () => {
    setSession({ ...session, accessToken: "old" });
    fetchMock.mockResolvedValue(jsonResponse(401, { code: "session_expired" }));
    await expect(refreshSession()).resolves.toBeNull();
    expect(getSession()).toBeNull();
  });

  it("throws RefreshUnavailableError on 503", async () => {
    fetchMock.mockResolvedValue(jsonResponse(503, { code: "upstream_unavailable" }));
    await expect(refreshSession()).rejects.toBeInstanceOf(RefreshUnavailableError);
  });

  it("throws RefreshUnavailableError on a network error", async () => {
    fetchMock.mockRejectedValue(new TypeError("offline"));
    await expect(refreshSession()).rejects.toBeInstanceOf(RefreshUnavailableError);
  });

  it("fetches again once the previous refresh settled", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, session));
    await refreshSession();
    fetchMock.mockResolvedValue(jsonResponse(200, session));
    await refreshSession();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe("msUntilRefresh", () => {
  it("refreshes one minute before expiry, never negative", () => {
    expect(msUntilRefresh(100_000, 0)).toBe(40_000);
    expect(msUntilRefresh(50_000, 0)).toBe(0);
    expect(msUntilRefresh(0, 10_000)).toBe(0);
  });
});
