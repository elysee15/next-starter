import { describe, expect, it } from "vitest";
import { buildCsp } from "./csp";

const prod = buildCsp("abc", { dev: false, apiOrigin: "https://api.test", https: true });

describe("buildCsp", () => {
  it("allows only nonce'd scripts with strict-dynamic", () => {
    expect(prod).toContain("script-src 'self' 'nonce-abc' 'strict-dynamic'");
    expect(prod).not.toContain("unsafe-eval");
  });

  it("lets the browser call the API origin", () => {
    expect(prod).toContain("connect-src 'self' https://api.test");
  });

  it("contains the hardening directives", () => {
    for (const directive of [
      "default-src 'self'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      "upgrade-insecure-requests",
    ]) {
      expect(prod).toContain(directive);
    }
  });

  it("adds unsafe-eval in development only", () => {
    expect(buildCsp("abc", { dev: true, apiOrigin: "https://api.test", https: true })).toContain(
      "'unsafe-eval'",
    );
  });

  it("omits upgrade-insecure-requests over plain http", () => {
    expect(
      buildCsp("abc", { dev: false, apiOrigin: "http://localhost:4010", https: false }),
    ).not.toContain("upgrade-insecure-requests");
  });
});
