import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import proxy from "./proxy";

const request = (path: string, cookie?: string) =>
  new NextRequest(`http://localhost:3000${path}`, cookie ? { headers: { cookie } } : undefined);

const locationPath = (res: Response) => {
  const location = res.headers.get("location");
  if (!location) return null;
  const url = new URL(location);
  return `${url.pathname}${url.search}`;
};

describe("proxy", () => {
  it("redirects a protected page to /login without the auth hint", () => {
    const res = proxy(request("/"));
    expect(res.status).toBe(307);
    expect(locationPath(res)).toBe("/login");
  });

  it("keeps the locale when redirecting to login", () => {
    expect(locationPath(proxy(request("/en")))).toBe("/en/login");
  });

  it("remembers a deep link as callbackUrl", () => {
    expect(locationPath(proxy(request("/en/settings?tab=1")))).toBe(
      "/en/login?callbackUrl=%2Fen%2Fsettings%3Ftab%3D1",
    );
  });

  it("sends a signed-in visitor from /login to /", () => {
    const res = proxy(request("/login", "auth_hint=1"));
    expect(res.status).toBe(307);
    expect(locationPath(res)).toBe("/");
    expect(locationPath(proxy(request("/en/login", "auth_hint=1")))).toBe("/en");
  });

  it("serves /login without the hint and attaches a nonce CSP", () => {
    const res = proxy(request("/login"));
    expect(res.headers.get("location")).toBeNull();
    expect(res.headers.get("content-security-policy")).toMatch(/'nonce-[^']+'/);
  });

  it("lets a protected page through with the hint", () => {
    const res = proxy(request("/", "auth_hint=1"));
    expect(res.headers.get("location")).toBeNull();
    expect(res.headers.get("content-security-policy")).toContain("strict-dynamic");
  });

  it("forwards the nonce to Next through the request headers", () => {
    const res = proxy(request("/login"));
    const csp = res.headers.get("content-security-policy") ?? "";
    const nonce = /'nonce-([^']+)'/.exec(csp)?.[1];
    // NextResponse.next({ request: { headers } }) exposes overridden request headers this way.
    expect(res.headers.get("x-middleware-request-x-nonce")).toBe(nonce);
    expect(res.headers.get("x-middleware-request-content-security-policy")).toBe(csp);
  });

  it("generates a new nonce per request", () => {
    const a = proxy(request("/login")).headers.get("content-security-policy");
    const b = proxy(request("/login")).headers.get("content-security-policy");
    expect(a).not.toBe(b);
  });
});
