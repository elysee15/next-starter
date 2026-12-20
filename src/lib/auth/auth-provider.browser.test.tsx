import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-react";
import { ApiError } from "@/lib/errors";
import { AuthProvider, useAuth } from "./auth-provider";
import { RefreshUnavailableError, refreshSession } from "./refresh";
import { clearSession, getSession, setSession } from "./token-store";

vi.mock("./refresh", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./refresh")>()),
  refreshSession: vi.fn(),
}));

const refreshMock = vi.mocked(refreshSession);
const session = {
  accessToken: "access-1",
  expiresAt: Date.now() + 300_000,
  user: { id: "u1", displayName: "Ada Demo", email: "demo@example.com" },
};
const resolveSession = () =>
  refreshMock.mockImplementation(async () => {
    setSession(session);
    return session;
  });

let fetchMock: ReturnType<typeof vi.fn<typeof fetch>>;
let auth: ReturnType<typeof useAuth>;

function Probe() {
  const value = useAuth();
  // Expose the context to the test body once rendered.
  useEffect(() => {
    auth = value;
  });
  return (
    <p>
      <span data-testid="status">{value.status}</span> <span>{value.user?.displayName}</span>
    </p>
  );
}

async function mount(queryClient = new QueryClient()) {
  const screen = await render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Probe />
      </AuthProvider>
    </QueryClientProvider>,
  );
  return { screen, status: screen.getByTestId("status") };
}

beforeEach(() => {
  refreshMock.mockReset();
  fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 204 }));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  clearSession();
});

describe("AuthProvider", () => {
  it("goes from loading to authenticated and exposes the user", async () => {
    let resolve!: (s: typeof session) => void;
    refreshMock.mockImplementation(
      () =>
        new Promise((r) => {
          resolve = (s) => {
            setSession(s);
            r(s);
          };
        }),
    );
    const { screen, status } = await mount();
    await expect.element(status).toHaveTextContent("loading");
    resolve(session);
    await expect.element(status).toHaveTextContent("authenticated");
    await expect.element(screen.getByText("Ada Demo")).toBeVisible();
  });

  it("is anonymous when there is no session", async () => {
    refreshMock.mockResolvedValue(null);
    const { status } = await mount();
    await expect.element(status).toHaveTextContent("anonymous");
  });

  it("logs out server-side and becomes anonymous when refresh is unavailable", async () => {
    refreshMock.mockRejectedValue(new RefreshUnavailableError());
    const { status } = await mount();
    await expect.element(status).toHaveTextContent("anonymous");
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/logout",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("logout clears the session, broadcasts and empties the query cache", async () => {
    resolveSession();
    const post = vi.spyOn(BroadcastChannel.prototype, "postMessage");
    const queryClient = new QueryClient();
    const { status } = await mount(queryClient);
    await expect.element(status).toHaveTextContent("authenticated");
    queryClient.setQueryData(["seeded"], 1);

    await auth.logout();

    await expect.element(status).toHaveTextContent("anonymous");
    expect(getSession()).toBeNull();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/logout",
      expect.objectContaining({ method: "POST" }),
    );
    expect(post).toHaveBeenCalledWith("logout");
    expect(queryClient.getQueryData(["seeded"])).toBeUndefined();
  });

  it("becomes anonymous when another tab broadcasts logout", async () => {
    resolveSession();
    const { status } = await mount();
    await expect.element(status).toHaveTextContent("authenticated");

    const otherTab = new BroadcastChannel("auth");
    otherTab.postMessage("logout");
    otherTab.close();

    await expect.element(status).toHaveTextContent("anonymous");
  });

  it("login rejects with a normalized ApiError on 401", async () => {
    refreshMock.mockResolvedValue(null);
    const { status } = await mount();
    await expect.element(status).toHaveTextContent("anonymous");
    fetchMock.mockResolvedValueOnce(
      Response.json({ code: "invalid_credentials" }, { status: 401 }),
    );

    const error = await auth.login({ email: "demo@example.com", password: "bad" }).catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).code).toBe("invalid_credentials");
  });

  it("login stores the session and becomes authenticated", async () => {
    refreshMock.mockResolvedValue(null);
    const { status } = await mount();
    await expect.element(status).toHaveTextContent("anonymous");
    fetchMock.mockResolvedValueOnce(Response.json(session));

    await auth.login({ email: "demo@example.com", password: "password" });

    await expect.element(status).toHaveTextContent("authenticated");
    const [url, init] = fetchMock.mock.calls.at(-1)!;
    expect(url).toBe("/api/auth/login");
    expect(new Headers(init?.headers).get("content-type")).toBe("application/json");
  });

  it("schedules a refresh one minute before expiry", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      refreshMock.mockImplementation(async () => {
        const s = { ...session, expiresAt: Date.now() + 120_000 };
        setSession(s);
        return s;
      });
      const { status } = await mount();
      await expect.element(status).toHaveTextContent("authenticated");
      expect(refreshMock).toHaveBeenCalledTimes(1);
      vi.advanceTimersByTime(60_000);
      expect(refreshMock).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });
});
