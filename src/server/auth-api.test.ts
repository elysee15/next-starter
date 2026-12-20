import { afterEach, describe, expect, it, vi } from "vitest";
import { InvalidApiResponseError } from "@/lib/errors";
import {
  loginUpstream,
  logoutUpstream,
  refreshUpstream,
  toClientSession,
  UpstreamAuthError,
  type UpstreamSession,
} from "./auth-api";

const session: UpstreamSession = {
  accessToken: "access-1",
  refreshToken: "refresh-1",
  expiresIn: 300,
  refreshExpiresIn: 86_400,
  user: { id: "u1", displayName: "Demo", email: "demo@example.com" },
};

const jsonResponse = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

function stubFetch(impl: (...args: Parameters<typeof fetch>) => Promise<Response>) {
  const fetchMock = vi.fn(impl);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("loginUpstream", () => {
  it("posts the credentials as JSON to the API", async () => {
    const fetchMock = stubFetch(async () => jsonResponse(200, session));
    await expect(loginUpstream({ email: "demo@example.com", password: "pw" })).resolves.toEqual(
      session,
    );

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("http://localhost:4010/auth/login");
    expect(init?.method).toBe("POST");
    expect(new Headers(init?.headers).get("content-type")).toBe("application/json");
    expect(JSON.parse(String(init?.body))).toEqual({ email: "demo@example.com", password: "pw" });
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it("throws UpstreamAuthError with the status on a non-2xx response", async () => {
    stubFetch(async () => jsonResponse(401, { code: "invalid_credentials" }));
    const error = await loginUpstream({ email: "a@b.co", password: "x" }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(UpstreamAuthError);
    expect((error as UpstreamAuthError).status).toBe(401);
  });

  it("turns a network failure into UpstreamAuthError 503", async () => {
    stubFetch(async () => {
      throw new TypeError("fetch failed");
    });
    const error = await loginUpstream({ email: "a@b.co", password: "x" }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(UpstreamAuthError);
    expect((error as UpstreamAuthError).status).toBe(503);
  });

  it("throws InvalidApiResponseError on an unexpected shape", async () => {
    stubFetch(async () => jsonResponse(200, { accessToken: "a" }));
    await expect(loginUpstream({ email: "a@b.co", password: "x" })).rejects.toBeInstanceOf(
      InvalidApiResponseError,
    );
  });

  it("throws InvalidApiResponseError on a non-JSON body", async () => {
    stubFetch(async () => new Response("<html>", { status: 200 }));
    await expect(loginUpstream({ email: "a@b.co", password: "x" })).rejects.toBeInstanceOf(
      InvalidApiResponseError,
    );
  });
});

describe("refreshUpstream", () => {
  it("posts the refresh token", async () => {
    const fetchMock = stubFetch(async () => jsonResponse(200, session));
    await refreshUpstream("refresh-0");
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("http://localhost:4010/auth/refresh");
    expect(JSON.parse(String(init?.body))).toEqual({ refreshToken: "refresh-0" });
  });
});

describe("logoutUpstream", () => {
  it("posts the refresh token and accepts 204", async () => {
    const fetchMock = stubFetch(async () => new Response(null, { status: 204 }));
    await expect(logoutUpstream("refresh-0")).resolves.toBeUndefined();
    expect(fetchMock.mock.calls[0]![0]).toBe("http://localhost:4010/auth/logout");
  });

  it("throws UpstreamAuthError on failure", async () => {
    stubFetch(async () => new Response(null, { status: 500 }));
    await expect(logoutUpstream("refresh-0")).rejects.toBeInstanceOf(UpstreamAuthError);
  });
});

describe("toClientSession", () => {
  it("computes expiresAt in ms and drops the refresh token", () => {
    const client = toClientSession(session, 1_000);
    expect(client.expiresAt).toBe(301_000);
    expect(client).not.toHaveProperty("refreshToken");
    expect(client).toEqual({ accessToken: "access-1", expiresAt: 301_000, user: session.user });
  });
});

describe("module load", () => {
  it("does not read API_URL at import (next build runs with SKIP_ENV_VALIDATION)", async () => {
    vi.resetModules();
    vi.doMock("@/env", () => ({ env: {} }));
    try {
      await expect(import("./auth-api")).resolves.toHaveProperty("loginUpstream");
    } finally {
      vi.doUnmock("@/env");
      vi.resetModules();
    }
  });
});
