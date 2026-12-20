import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "vitest-browser-react";
import { ApiError } from "@/lib/errors";
import { WithIntl } from "@/test/intl";
import { updateName } from "../api/mutations";
import { useUpdateName } from "./use-update-name";

vi.mock("../api/mutations", () => ({ updateName: vi.fn() }));
vi.mock("@/lib/api-client", () => ({
  api: { get: vi.fn(async () => ({ id: "1", displayName: "Ana", email: "ana@x.io" })) },
}));
vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));

const update = vi.mocked(updateName);
let queryClient: QueryClient;

const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(
    WithIntl,
    null,
    createElement(QueryClientProvider, { client: queryClient }, children),
  );

async function submit(displayName: string) {
  const { result, act } = await renderHook(() => useUpdateName(), { wrapper });
  // The form only renders once the profile is loaded (ProfileCard).
  await vi.waitFor(() => expect(result.current.form.getValues("displayName")).toBe("Ana"));
  await act(async () => {
    result.current.form.setValue("displayName", displayName);
    await result.current.onSubmit();
  });
  return result;
}

beforeEach(() => {
  update.mockReset();
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
});

describe("useUpdateName", () => {
  it("invalidates the profile queries on success", async () => {
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");
    update.mockResolvedValue({ id: "1", displayName: "Bea", email: "ana@x.io" });
    await submit("Bea");
    expect(update).toHaveBeenCalledWith({ displayName: "Bea" });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["profile"] });
  });

  it("maps API field errors onto the field", async () => {
    update.mockRejectedValue(
      new ApiError({ status: 422, fieldErrors: { displayName: ["too_long"] } }),
    );
    const result = await submit("Bea");
    expect(result.current.form.getFieldState("displayName").error?.message).toBe(
      "profile.form.nameInvalid",
    );
  });

  it("blocks an empty name without a network call", async () => {
    const result = await submit("   ");
    expect(update).not.toHaveBeenCalled();
    expect(result.current.form.getFieldState("displayName").error?.message).toBe(
      "profile.form.nameRequired",
    );
  });
});
