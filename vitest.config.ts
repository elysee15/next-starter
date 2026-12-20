import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const src = fileURLToPath(new URL("./src", import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": src,
      // server-only throws outside a React Server environment; its empty entry keeps server code testable under node.
      "server-only": fileURLToPath(new URL("./node_modules/server-only/empty.js", import.meta.url)),
    },
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          environment: "node",
          // next-intl's ESM build imports "next/server" without an extension; let Vite resolve it.
          server: { deps: { inline: ["next-intl"] } },
          // Same public values as .env.e2e; TZ pinned so date formatting is deterministic.
          env: {
            TZ: "UTC",
            NEXT_PUBLIC_APP_URL: "http://localhost:3000",
            NEXT_PUBLIC_API_URL: "http://localhost:4010",
            API_URL: "http://localhost:4010",
          },
          include: ["src/**/*.test.ts", "scripts/**/*.test.ts"],
          exclude: ["**/*.browser.test.*", "**/node_modules/**", "scripts/lint-fixtures/**"],
        },
      },
    ],
  },
});
