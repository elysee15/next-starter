import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { InvalidApiResponseError } from "@/lib/errors";
import { loginUpstream, UpstreamAuthError } from "@/server/auth-api";
import { authRequest, upstreamSession } from "../test-helpers";
import { POST } from "./route";

vi.mock("@/server/auth-api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/server/auth-api")>()),
  loginUpstream: vi.fn(),
}));

const creds = { email: "demo@example.com", password: "s3cret-pw" };
const login = vi.mocked(loginUpstream);

beforeEach(() => vi.clearAllMocks());
afterEach(() => vi.restoreAllMocks());

async function call(body: unknown = creds, origin?: string) {
  const res = await POST(authRequest("/api/auth/login", body, { origin }));
  expect(res.headers.get("cache-control")).toBe("no-store");
  return res;
}

describe("POST /api/auth/login", () => {
  it("rejects an untrusted origin with 403 forbidden_origin", async () => {
    const res = await call(creds, "https://evil.example");
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ code: "forbidden_origin" });
    expect(login).not.toHaveBeenCalled();
  });

  it("rejects an invalid body with 400 invalid_request", async () => {
    const res = await call({ email: "nope" });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ code: "invalid_request" });
  });

  it("returns the client session and sets session cookies on success", async () => {
    login.mockResolvedValueOnce(upstreamSession);
    const res = await call();
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body).toMatchObject({ accessToken: "access-1", user: upstreamSession.user });
    expect(typeof body.expiresAt).toBe("number");
    expect(JSON.stringify(body)).not.toContain("refresh-");
    expect(res.cookies.get("refresh_token")).toMatchObject({ value: "refresh-1", maxAge: 86_400 });
    expect(res.cookies.get("auth_hint")?.value).toBe("1");
  });

  it.each([400, 401])("maps upstream %i to 401 invalid_credentials", async (status) => {
    login.mockRejectedValueOnce(new UpstreamAuthError(status));
    const res = await call();
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ code: "invalid_credentials" });
  });

  it("maps upstream 429 to 429 too_many_requests", async () => {
    login.mockRejectedValueOnce(new UpstreamAuthError(429));
    const res = await call();
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ code: "too_many_requests" });
  });

  it.each([
    ["5xx", new UpstreamAuthError(500)],
    ["network", new UpstreamAuthError(503)],
    ["invalid shape", new InvalidApiResponseError([])],
  ])("maps upstream %s to 502 upstream_unavailable", async (_label, error) => {
    login.mockRejectedValueOnce(error);
    const res = await call();
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ code: "upstream_unavailable" });
  });

  it("never logs the password", async () => {
    const spies = (["log", "warn", "error"] as const).map((m) =>
      vi.spyOn(console, m).mockImplementation(() => {}),
    );
    login.mockRejectedValueOnce(new UpstreamAuthError(500));
    await call();
    login.mockRejectedValueOnce(new Error("boom"));
    await call();
    const logged = JSON.stringify(spies.flatMap((s) => s.mock.calls));
    expect(logged).not.toContain(creds.password);
  });
});
