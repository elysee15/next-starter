import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { InvalidApiResponseError } from "@/lib/errors";
import { refreshUpstream, UpstreamAuthError } from "@/server/auth-api";
import { authRequest, upstreamSession } from "../test-helpers";
import { POST } from "./route";

vi.mock("@/server/auth-api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/server/auth-api")>()),
  refreshUpstream: vi.fn(),
}));

const refresh = vi.mocked(refreshUpstream);
const COOKIE = "refresh_token=refresh-old";

async function call(opts: { origin?: string; cookie?: string } = { cookie: COOKIE }) {
  const res = await POST(authRequest("/api/auth/refresh", {}, opts));
  expect(res.headers.get("cache-control")).toBe("no-store");
  return res;
}

const expectCleared = (
  res: Response & { cookies: { get(n: string): { maxAge?: number } | undefined } },
) => {
  expect(res.cookies.get("refresh_token")?.maxAge).toBe(0);
  expect(res.cookies.get("auth_hint")?.maxAge).toBe(0);
};

beforeEach(() => vi.clearAllMocks());
afterEach(() => vi.restoreAllMocks());

describe("POST /api/auth/refresh", () => {
  it("rejects an untrusted origin with 403 forbidden_origin", async () => {
    const res = await call({ origin: "https://evil.example", cookie: COOKIE });
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ code: "forbidden_origin" });
    expect(refresh).not.toHaveBeenCalled();
  });

  it("returns 401 session_expired and clears cookies without a refresh cookie", async () => {
    const res = await call({});
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ code: "session_expired" });
    expectCleared(res);
  });

  it("rotates cookies and returns the client session on success", async () => {
    refresh.mockResolvedValueOnce({ ...upstreamSession, refreshToken: "refresh-new" });
    const res = await call();
    expect(refresh).toHaveBeenCalledWith("refresh-old");
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ accessToken: "access-1", user: upstreamSession.user });
    expect(JSON.stringify(body)).not.toContain("refresh-");
    expect(res.cookies.get("refresh_token")).toMatchObject({
      value: "refresh-new",
      maxAge: 86_400,
    });
  });

  it.each([400, 401])(
    "maps upstream %i to 401 session_expired and clears cookies",
    async (status) => {
      refresh.mockRejectedValueOnce(new UpstreamAuthError(status));
      const res = await call();
      expect(res.status).toBe(401);
      expect(await res.json()).toEqual({ code: "session_expired" });
      expectCleared(res);
    },
  );

  it.each([
    ["5xx", new UpstreamAuthError(502)],
    ["network", new UpstreamAuthError(503)],
    ["invalid shape", new InvalidApiResponseError([])],
  ])("maps upstream %s to 503 upstream_unavailable and leaves cookies alone", async (_l, error) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    refresh.mockRejectedValueOnce(error);
    const res = await call();
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ code: "upstream_unavailable" });
    expect(res.headers.get("set-cookie")).toBeNull();
  });
});
