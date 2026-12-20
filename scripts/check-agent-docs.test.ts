import { describe, expect, it } from "vitest";
import { findBrokenRefs } from "./check-agent-docs";

const existing = new Set(["src/lib/api-client.ts", "src/lib/"]);
const exists = (p: string) => existing.has(p);
const scripts = ["test", "lint", "check"];
const check = (content: string) =>
  findBrokenRefs([{ path: "AGENTS.md", content }], exists, scripts);

describe("findBrokenRefs", () => {
  it("reports a missing path", () => {
    expect(check("see `src/lib/missing.ts`")).toEqual([
      "AGENTS.md: missing path `src/lib/missing.ts`",
    ]);
  });

  it("ignores placeholders", () => {
    expect(check("put it in `src/features/<f>/api/` or `src/**/*.ts`")).toEqual([]);
  });

  it("resolves @/ to src/", () => {
    expect(check("use `@/lib/api-client.ts`")).toEqual([]);
  });

  it("accepts an existing directory", () => {
    expect(check("in `src/lib/`")).toEqual([]);
  });

  it("reports an unknown script", () => {
    expect(check("run `bun run nope`")).toEqual(["AGENTS.md: unknown script `nope`"]);
    expect(check("run `bun nope`")).toEqual(["AGENTS.md: unknown script `nope`"]);
  });

  it("accepts known scripts and bun built-ins", () => {
    expect(check("`bun run test`, `bun lint`, `bun install`, `bun add zod`, `bun check`")).toEqual(
      [],
    );
  });

  it("ignores plain words and bun followed by a file", () => {
    expect(check("`useAuth` and `bun e2e/mock-api.ts`")).toEqual([]);
  });
});
