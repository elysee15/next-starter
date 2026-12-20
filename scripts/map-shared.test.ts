import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { buildSharedIndex } from "./map-shared";

const fixture = resolve(import.meta.dirname, "fixtures/shared");

describe("buildSharedIndex", () => {
  it("lists exports under their file", () => {
    const index = buildSharedIndex(fixture);
    const section = index.slice(index.indexOf("src/lib/a.ts"));
    expect(section).toContain("`foo`");
    expect(section).toContain("`bar`");
  });

  it("skips shadcn components/ui", () => {
    const index = buildSharedIndex(fixture);
    expect(index).not.toContain("components/ui");
    expect(index).not.toContain("Button");
  });
});
