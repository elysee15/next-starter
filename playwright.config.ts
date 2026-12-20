import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { defineConfig, devices } from "@playwright/test";

// E2E_PORT lets a dev run the suite while another app holds 3000.
const port = Number(process.env.E2E_PORT ?? 3000);
const baseURL = `http://localhost:${port}`;
// .env.e2e values win over .env.local: Next gives the process env precedence.
const appEnv = {
  ...(parseEnv(readFileSync(".env.e2e", "utf8")) as Record<string, string>),
  NEXT_PUBLIC_APP_URL: baseURL,
  PORT: String(port),
};

export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  // fr-FR: the spec asserts the source-locale (fr) copy; Desktop Chrome sends en-US.
  use: { baseURL, locale: "fr-FR", trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "bun run mock:api",
      port: 4010,
      env: { MOCK_API_ORIGIN: baseURL },
      reuseExistingServer: !process.env.CI,
    },
    {
      command: "bun run build && bun run start",
      url: `${baseURL}/login`,
      env: appEnv,
      timeout: 180_000,
      reuseExistingServer: !process.env.CI,
    },
  ],
});
