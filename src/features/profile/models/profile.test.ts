import { describe, expect, it } from "vitest";
import { formatDisplayName, toProfile } from "./profile";

describe("profile model", () => {
  it("falls back to the email local part when the name is blank", () => {
    expect(formatDisplayName({ id: "1", displayName: "  ", email: "ana@x.io" })).toBe("ana");
  });

  it("uses the display name when present", () => {
    expect(formatDisplayName({ id: "1", displayName: "Ana", email: "ana@x.io" })).toBe("Ana");
  });

  it("maps the dto to a profile", () => {
    expect(toProfile({ id: "1", displayName: "Ana", email: "ana@x.io" })).toEqual({
      id: "1",
      displayName: "Ana",
      email: "ana@x.io",
    });
  });
});
