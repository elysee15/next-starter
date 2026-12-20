import { describe, expect, it } from "vitest";
import { formatDate, parseApiDate } from "./dates";

describe("formatDate", () => {
  it("formats with the French locale", () => {
    expect(formatDate(new Date("2026-12-20T10:00:00Z"), "d MMMM yyyy", "fr")).toBe(
      "20 décembre 2026",
    );
  });

  it("formats with the English locale", () => {
    expect(formatDate(new Date("2026-12-20T10:00:00Z"), "d MMMM yyyy", "en")).toBe(
      "20 December 2026",
    );
  });
});

describe("parseApiDate", () => {
  it("parses an ISO string", () => {
    expect(parseApiDate("2026-12-20T10:00:00Z").toISOString()).toBe("2026-12-20T10:00:00.000Z");
  });

  it("throws on an invalid date", () => {
    expect(() => parseApiDate("nope")).toThrow();
  });
});
