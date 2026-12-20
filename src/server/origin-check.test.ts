import { describe, expect, it } from "vitest";
import { isTrustedAuthRequest } from "./origin-check";

const request = (headers: Record<string, string>) =>
  new Request("http://localhost:3000/api/auth/login", { method: "POST", headers });

describe("isTrustedAuthRequest", () => {
  it("accepts the app origin with a JSON content type", () => {
    expect(
      isTrustedAuthRequest(
        request({
          origin: "http://localhost:3000",
          "content-type": "application/json; charset=utf-8",
        }),
      ),
    ).toBe(true);
  });

  it("rejects another origin", () => {
    expect(
      isTrustedAuthRequest(
        request({ origin: "http://evil.test", "content-type": "application/json" }),
      ),
    ).toBe(false);
  });

  it("rejects a request without Origin", () => {
    expect(isTrustedAuthRequest(request({ "content-type": "application/json" }))).toBe(false);
  });

  it("rejects a non-JSON content type", () => {
    expect(
      isTrustedAuthRequest(
        request({ origin: "http://localhost:3000", "content-type": "text/plain" }),
      ),
    ).toBe(false);
  });
});
