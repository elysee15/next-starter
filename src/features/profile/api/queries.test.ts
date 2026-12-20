import { describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api-client";
import { profileDtoSchema } from "../schemas";
import { getMe, profileQueries } from "./queries";

vi.mock("@/lib/api-client", () => ({ api: { get: vi.fn() } }));

describe("profile queries", () => {
  it("nests the me key under the feature key", () => {
    const key = profileQueries.me().queryKey;
    expect(key).toEqual(["profile", "me"]);
    expect(key.slice(0, profileQueries.all().length)).toEqual([...profileQueries.all()]);
  });

  it("getMe fetches /me and returns a profile", async () => {
    vi.mocked(api.get).mockResolvedValueOnce({ id: "1", displayName: "Ana", email: "ana@x.io" });
    await expect(getMe()).resolves.toEqual({ id: "1", displayName: "Ana", email: "ana@x.io" });
    expect(api.get).toHaveBeenCalledWith("/me", profileDtoSchema);
  });
});
