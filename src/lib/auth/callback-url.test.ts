import { describe, expect, it } from "vitest";
import { safeCallbackUrl } from "./callback-url";

describe("safeCallbackUrl", () => {
  it.each(["/settings?tab=1", "/", "/en/settings"])("keeps the same-origin path %s", (path) => {
    expect(safeCallbackUrl(path)).toBe(path);
  });

  it("returns the decoded path", () => {
    expect(safeCallbackUrl("%2Fsettings%3Ftab%3D1")).toBe("/settings?tab=1");
  });

  it.each([
    "//evil.com",
    "/\\evil.com",
    "https://evil.com",
    "%2F%2Fevil.com",
    "javascript:alert(1)",
    "/\t/evil.com",
    "%E0%A4%A",
    "",
    null,
    undefined,
  ])("falls back to / for %j", (raw) => {
    expect(safeCallbackUrl(raw)).toBe("/");
  });
});
