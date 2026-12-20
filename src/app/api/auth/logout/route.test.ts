import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { logoutUpstream } from "@/server/auth-api";
import { authRequest } from "../test-helpers";
import { POST } from "./route";

vi.mock("@/server/auth-api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/server/auth-api")>()),
  logoutUpstream: vi.fn(),
}));

const logout = vi.mocked(logoutUpstream);

async function call(
  opts: { origin?: string; cookie?: string } = { cookie: "refresh_token=refresh-old" },
) {
  const res = await POST(authRequest("/api/auth/logout", {}, opts));
  expect(res.headers.get("cache-control")).toBe("no-store");
  return res;
}

beforeEach(() => vi.clearAllMocks());
afterEach(() => vi.restoreAllMocks());

describe("POST /api/auth/logout", () => {
  it("rejects an untrusted origin with 403 forbidden_origin", async () => {
    const res = await call({ origin: "https://evil.example" });
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ code: "forbidden_origin" });
    expect(logout).not.toHaveBeenCalled();
  });

  it("returns 204, clears cookies and revokes upstream", async () => {
    logout.mockResolvedValueOnce();
    const res = await call();
    expect(res.status).toBe(204);
    expect(logout).toHaveBeenCalledWith("refresh-old");
    expect(res.cookies.get("refresh_token")?.maxAge).toBe(0);
    expect(res.cookies.get("auth_hint")?.maxAge).toBe(0);
  });

  it("still returns 204 and logs when the upstream logout fails", async () => {
    const err = vi.spyOn(console, "warn").mockImplementation(() => {});
    logout.mockRejectedValueOnce(new Error("down"));
    const res = await call();
    expect(res.status).toBe(204);
    expect(res.cookies.get("refresh_token")?.maxAge).toBe(0);
    expect(err).toHaveBeenCalled();
    expect(JSON.stringify(err.mock.calls)).not.toContain("refresh-old");
  });

  it("returns 204 without calling upstream when there is no refresh cookie", async () => {
    const res = await call({});
    expect(res.status).toBe(204);
    expect(logout).not.toHaveBeenCalled();
  });
});
