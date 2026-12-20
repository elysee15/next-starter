import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "vitest-browser-react";
import { useAuth } from "@/lib/auth/auth-provider";
import { ApiError } from "@/lib/errors";
import { useLogin } from "./use-login";

const nav = vi.hoisted(() => ({ replace: vi.fn(), search: "" }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: nav.replace }),
  useSearchParams: () => new URLSearchParams(nav.search),
}));
vi.mock("@/lib/auth/auth-provider", () => ({ useAuth: vi.fn() }));

const login = vi.fn<(input: { email: string; password: string }) => Promise<void>>();

beforeEach(() => {
  nav.replace.mockReset();
  nav.search = "";
  login.mockReset();
  vi.mocked(useAuth).mockReturnValue({ status: "anonymous", user: null, login, logout: vi.fn() });
});

async function submit(email: string, password = "password") {
  const { result, act } = await renderHook(() => useLogin());
  await act(async () => {
    result.current.form.setValue("email", email);
    result.current.form.setValue("password", password);
    await result.current.onSubmit();
  });
  return result;
}

describe("useLogin", () => {
  it("does not call login when the email is invalid", async () => {
    const result = await submit("not-an-email");
    expect(login).not.toHaveBeenCalled();
    expect(result.current.form.formState.errors.email?.message).toBe("auth.login.emailInvalid");
  });

  it("redirects to the callback url on success", async () => {
    nav.search = "callbackUrl=%2Fsettings";
    login.mockResolvedValue();
    await submit("demo@example.com");
    expect(login).toHaveBeenCalledWith({ email: "demo@example.com", password: "password" });
    expect(nav.replace).toHaveBeenCalledWith("/settings");
  });

  it("ignores an external callback url", async () => {
    nav.search = "callbackUrl=%2F%2Fevil.com";
    login.mockResolvedValue();
    await submit("demo@example.com");
    expect(nav.replace).toHaveBeenCalledWith("/");
  });

  it("exposes the error key on ApiError", async () => {
    login.mockRejectedValue(new ApiError({ status: 401, code: "invalid_credentials" }));
    const result = await submit("demo@example.com");
    expect(result.current.errorKey).toBe("errors.invalid_credentials");
    expect(nav.replace).not.toHaveBeenCalled();
  });
});
