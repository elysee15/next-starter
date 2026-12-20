import { describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api-client";
import { profileDtoSchema } from "../schemas";
import { updateName } from "./mutations";

vi.mock("@/lib/api-client", () => ({ api: { patch: vi.fn() } }));

describe("profile mutations", () => {
  it("updateName patches /me and returns a profile", async () => {
    vi.mocked(api.patch).mockResolvedValueOnce({ id: "1", displayName: "Ana", email: "ana@x.io" });
    await expect(updateName({ displayName: "Ana" })).resolves.toMatchObject({ displayName: "Ana" });
    expect(api.patch).toHaveBeenCalledWith("/me", { displayName: "Ana" }, profileDtoSchema);
  });
});
