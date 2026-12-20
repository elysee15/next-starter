import { fileURLToPath } from "node:url";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

const src = fileURLToPath(new URL("./src", import.meta.url));

// Same public values as .env.e2e. Also seeded into process.env: the Storybook Next plugin
// loads next.config.ts, which validates env at import time.
const testEnv = {
  NEXT_PUBLIC_APP_URL: "http://localhost:3000",
  NEXT_PUBLIC_API_URL: "http://localhost:4010",
  API_URL: "http://localhost:4010",
};
for (const [key, value] of Object.entries(testEnv)) process.env[key] ??= value;

// A fresh object per project: vitest names instances by mutating this config.
const browser = () => ({
  enabled: true,
  headless: true,
  provider: playwright(),
  instances: [{ browser: "chromium" as const }],
});

export default defineConfig({
  resolve: {
    alias: {
      "@": src,
      // server-only throws outside a React Server environment; its empty entry keeps server code testable under node.
      "server-only": fileURLToPath(new URL("./node_modules/server-only/empty.js", import.meta.url)),
    },
  },
  test: {
    coverage: {
      provider: "v8",
      include: ["src/**"],
      exclude: ["src/components/ui/**", "**/*.stories.tsx", "src/app/**/{layout,page}.tsx"],
      thresholds: { lines: 80, functions: 80, branches: 80 },
    },
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          environment: "node",
          // next-intl's ESM build imports "next/server" without an extension; let Vite resolve it.
          server: { deps: { inline: ["next-intl"] } },
          // TZ pinned so date formatting is deterministic.
          env: { TZ: "UTC", ...testEnv },
          include: ["src/**/*.test.ts", "scripts/**/*.test.ts"],
          exclude: ["**/*.browser.test.*", "**/node_modules/**", "scripts/lint-fixtures/**"],
        },
      },
      {
        extends: true,
        // Next inlines process.env at build time; the browser has no process.
        define: { "process.env": JSON.stringify({ NODE_ENV: "test", ...testEnv }) },
        test: {
          name: "browser",
          include: ["src/**/*.browser.test.{ts,tsx}"],
          browser: browser(),
        },
      },
      {
        extends: true,
        plugins: [
          storybookTest({ configDir: fileURLToPath(new URL("./.storybook", import.meta.url)) }),
        ],
        test: { name: "storybook", browser: browser() },
      },
    ],
  },
});
