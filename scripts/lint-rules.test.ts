import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterAll, describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "..");
const oxlintBin = join(root, "node_modules/.bin/oxlint");
const workDirs: string[] = [];

type Case = { name: string; file: string; code: string; expectError: boolean };

const forbiddenPackages = ["axios", "dayjs", "moment", "luxon", "zod/v4"];

const cases: Case[] = [
  {
    name: "feature → other feature (alias)",
    file: "src/features/a/hooks/x.ts",
    code: 'import "@/features/b/api/queries";',
    expectError: true,
  },
  {
    name: "feature → other feature (relative)",
    file: "src/features/a/hooks/x.ts",
    code: 'import "../../b/api/queries";',
    expectError: true,
  },
  {
    name: "feature → other feature (relative, depth 3)",
    file: "src/features/a/components/sub/x.tsx",
    code: 'import "../../../b/api/queries";',
    expectError: true,
  },
  {
    name: "feature → itself (relative)",
    file: "src/features/a/hooks/x.ts",
    code: 'import "../api/queries";',
    expectError: false,
  },
  {
    name: "feature → itself (relative, depth 3)",
    file: "src/features/a/components/sub/x.tsx",
    code: 'import "../../hooks/use-x";',
    expectError: false,
  },
  {
    name: "feature → common layer",
    file: "src/features/a/hooks/x.ts",
    code: 'import "@/lib/api-client";',
    expectError: false,
  },
  {
    name: "common layer → feature",
    file: "src/lib/x.ts",
    code: 'import "@/features/a/api/queries";',
    expectError: true,
  },
  {
    name: "common layer → feature (relative)",
    file: "src/components/x.tsx",
    code: 'import "../features/a/api/queries";',
    expectError: true,
  },
  {
    name: "impure models (react)",
    file: "src/features/a/models/x.ts",
    code: 'import "react";',
    expectError: true,
  },
  {
    name: "impure models (next)",
    file: "src/features/a/models/x.ts",
    code: 'import "next/navigation";',
    expectError: true,
  },
  {
    name: "impure models (api-client)",
    file: "src/models/x/y.ts",
    code: 'import "@/lib/api-client";',
    expectError: true,
  },
  {
    name: "impure models (lib/auth)",
    file: "src/models/x/y.ts",
    code: 'import "@/lib/auth/token-store";',
    expectError: true,
  },
  {
    name: "impure models (relative hooks)",
    file: "src/features/a/models/x.ts",
    code: 'import "../hooks/use-x";',
    expectError: true,
  },
  {
    name: "pure models (date-fns)",
    file: "src/features/a/models/x.ts",
    code: 'import "date-fns";',
    expectError: false,
  },
  {
    name: "shared models → feature",
    file: "src/models/x/y.ts",
    code: 'import "@/features/a/models/x";',
    expectError: true,
  },
  {
    name: "server outside app/api",
    file: "src/features/a/api/x.ts",
    code: 'import "@/server/cookies";',
    expectError: true,
  },
  {
    name: "server from lib (relative)",
    file: "src/lib/x.ts",
    code: 'import "../server/cookies";',
    expectError: true,
  },
  {
    name: "server from app/api",
    file: "src/app/api/auth/login/route.ts",
    code: 'import "@/server/cookies";',
    expectError: false,
  },
  {
    name: "server from proxy",
    file: "src/proxy.ts",
    code: 'import "@/server/cookies";',
    expectError: false,
  },
  {
    name: "server from app page",
    file: "src/app/[locale]/page.tsx",
    code: 'import "@/server/cookies";',
    expectError: true,
  },
  {
    name: "process.env",
    file: "src/lib/x.ts",
    code: "export const x = process.env.X;",
    expectError: true,
  },
  {
    name: "process.env in env.ts",
    file: "src/env.ts",
    code: "export const x = process.env.X;",
    expectError: false,
  },
  ...forbiddenPackages.flatMap((pkg) => [
    {
      name: `forbidden import ${pkg} (lib)`,
      file: "src/lib/x.ts",
      code: `import "${pkg}";`,
      expectError: true,
    },
    {
      name: `forbidden import ${pkg} (feature)`,
      file: "src/features/a/api/x.ts",
      code: `import "${pkg}";`,
      expectError: true,
    },
    {
      name: `forbidden import ${pkg} (app/api)`,
      file: "src/app/api/auth/login/route.ts",
      code: `import "${pkg}";`,
      expectError: true,
    },
  ]),
  { name: "console", file: "src/lib/x.ts", code: "console.log(1);", expectError: true },
  {
    name: "console in logger",
    file: "src/lib/logger.ts",
    code: "console.log(1);",
    expectError: false,
  },
  {
    name: "localStorage in lib/auth",
    file: "src/lib/auth/x.ts",
    code: 'localStorage.setItem("a", "b");',
    expectError: true,
  },
  {
    name: "sessionStorage in lib/auth",
    file: "src/lib/auth/x.ts",
    code: 'sessionStorage.setItem("a", "b");',
    expectError: true,
  },
  {
    name: "process.env in lib/auth",
    file: "src/lib/auth/x.ts",
    code: "export const x = process.env.X;",
    expectError: true,
  },
  {
    name: "dangerouslySetInnerHTML",
    file: "src/components/x.tsx",
    code: 'export const X = () => <div dangerouslySetInnerHTML={{ __html: "" }} />;',
    expectError: true,
  },
];

function lintFixture(file: string, code: string) {
  const dir = mkdtempSync(join(tmpdir(), "lint-rules-"));
  workDirs.push(dir);
  copyFileSync(join(root, "oxlint.config.ts"), join(dir, "oxlint.config.ts"));
  const target = join(dir, file);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, `${code}\n`);
  return spawnSync(oxlintBin, ["-c", "oxlint.config.ts", "--deny-warnings", file], {
    cwd: dir,
    encoding: "utf8",
  });
}

afterAll(() => {
  for (const dir of workDirs) rmSync(dir, { recursive: true, force: true });
});

describe("oxlint architecture rules", () => {
  it.each(cases)("$name", ({ file, code, expectError }) => {
    const result = lintFixture(file, code);
    const output = `${result.stdout}${result.stderr}`;
    // Exit 1 = lint errors; anything else (config error, crash) must never count as a pass.
    expect(result.status, output).toBe(expectError ? 1 : 0);
  });
});
