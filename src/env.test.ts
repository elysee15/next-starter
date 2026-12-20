import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const valid = {
  NEXT_PUBLIC_APP_URL: "http://localhost:3000",
  NEXT_PUBLIC_API_URL: "http://localhost:4010",
  API_URL: "http://localhost:4010",
  SKIP_ENV_VALIDATION: "",
};

function stubEnv(values: Record<string, string | undefined>) {
  for (const [key, value] of Object.entries(values)) vi.stubEnv(key, value);
}

describe("env", () => {
  beforeEach(() => {
    vi.resetModules();
    stubEnv({ ...valid, LOG_LEVEL: undefined });
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("rejects a non-URL NEXT_PUBLIC_API_URL", async () => {
    stubEnv({ NEXT_PUBLIC_API_URL: "not-a-url" });
    await expect(import("./env")).rejects.toThrow(/Invalid environment variables/);
  });

  it("defaults LOG_LEVEL to info", async () => {
    const { env } = await import("./env");
    expect(env.LOG_LEVEL).toBe("info");
  });

  it("treats empty strings as undefined", async () => {
    stubEnv({ API_URL: "" });
    await expect(import("./env")).rejects.toThrow(/Invalid environment variables/);
  });
});
