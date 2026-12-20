import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-react";
import messages from "../../../messages/fr.json";
import { type AuthStatus, useAuth } from "./auth-provider";
import { RequireAuth } from "./require-auth";

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/settings",
}));
vi.mock("./auth-provider", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./auth-provider")>()),
  useAuth: vi.fn(),
}));

const setStatus = (status: AuthStatus) =>
  vi.mocked(useAuth).mockReturnValue({
    status,
    user: null,
    login: vi.fn(),
    logout: vi.fn(),
  });

const mount = () =>
  render(
    <NextIntlClientProvider locale="fr" messages={messages}>
      <RequireAuth>
        <p>secret</p>
      </RequireAuth>
    </NextIntlClientProvider>,
  );

beforeEach(() => replace.mockReset());

describe("RequireAuth", () => {
  it("shows a skeleton while loading", async () => {
    setStatus("loading");
    const screen = await mount();
    await expect.element(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.getByText("secret").query()).toBeNull();
    expect(replace).not.toHaveBeenCalled();
  });

  it("redirects anonymous users to login with the current path", async () => {
    setStatus("anonymous");
    const screen = await mount();
    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith("/login?callbackUrl=%2Fsettings"));
    expect(screen.getByText("secret").query()).toBeNull();
  });

  it("renders children when authenticated", async () => {
    setStatus("authenticated");
    const screen = await mount();
    await expect.element(screen.getByText("secret")).toBeVisible();
  });
});
