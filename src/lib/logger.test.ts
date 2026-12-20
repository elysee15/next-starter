import { afterEach, describe, expect, it, vi } from "vitest";
import { logger, redact } from "./logger";

describe("redact", () => {
  it("masks sensitive keys recursively and keeps the rest", () => {
    expect(
      redact({
        email: "a",
        password: "p",
        nested: { accessToken: "t" },
        headers: { Authorization: "B" },
        list: [{ refreshToken: "r" }],
      }),
    ).toEqual({
      email: "a",
      password: "[REDACTED]",
      nested: { accessToken: "[REDACTED]" },
      headers: { Authorization: "[REDACTED]" },
      list: [{ refreshToken: "[REDACTED]" }],
    });
  });
});

describe("logger", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("writes one parseable JSON line with redacted context", () => {
    const spy = vi.spyOn(console, "log").mockImplementation(() => {});
    logger.info("login", { email: "a", password: "secret" });
    expect(spy).toHaveBeenCalledTimes(1);
    const line = JSON.parse(String(spy.mock.calls[0]?.[0]));
    expect(line).toMatchObject({
      level: "info",
      message: "login",
      email: "a",
      password: "[REDACTED]",
    });
    expect(typeof line.time).toBe("string");
  });

  it("ignores debug at the default info level", () => {
    const spy = vi.spyOn(console, "log").mockImplementation(() => {});
    logger.debug("noise");
    expect(spy).not.toHaveBeenCalled();
  });

  it("writes errors to console.error", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    logger.error("boom");
    expect(spy).toHaveBeenCalledTimes(1);
  });
});
