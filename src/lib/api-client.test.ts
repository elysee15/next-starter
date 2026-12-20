import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { api } from "./api-client";
import { clearSession, setSession } from "./auth/token-store";
import { ApiError, InvalidApiResponseError } from "./errors";

const meSchema = z.object({ id: z.string() });

const jsonResponse = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

let fetchMock: ReturnType<typeof vi.fn<typeof fetch>>;

beforeEach(() => {
  fetchMock = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  clearSession();
});

const signIn = (token: string) =>
  setSession({
    accessToken: token,
    expiresAt: Date.now() + 300_000,
    user: { id: "u1", displayName: "Demo", email: "demo@example.com" },
  });

const sentHeaders = (call = 0) => new Headers(fetchMock.mock.calls[call]?.[1]?.headers);

describe("api client", () => {
  it("sends the bearer token, omits credentials and parses the response", async () => {
    signIn("t1");
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { id: "u1" }));

    await expect(api.get("/me", meSchema)).resolves.toEqual({ id: "u1" });

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("http://localhost:4010/me");
    expect(init?.credentials).toBe("omit");
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    expect(sentHeaders().get("authorization")).toBe("Bearer t1");
  });

  it("sends no Authorization header without a token", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { id: "u1" }));
    await api.get("/me", meSchema);
    expect(sentHeaders().has("authorization")).toBe(false);
  });

  it("sends a JSON body with its content type", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { id: "u1" }));
    await api.patch("/me", { displayName: "Ana" }, meSchema);
    const init = fetchMock.mock.calls[0]![1];
    expect(init?.method).toBe("PATCH");
    expect(sentHeaders().get("content-type")).toBe("application/json");
    expect(JSON.parse(String(init?.body))).toEqual({ displayName: "Ana" });
  });

  it("throws InvalidApiResponseError when the response does not match the schema", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { nope: true }));
    await expect(api.get("/me", meSchema)).rejects.toBeInstanceOf(InvalidApiResponseError);
  });

  it("throws a normalized ApiError with field errors", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(422, { code: "invalid_request", fieldErrors: { displayName: ["too_long"] } }),
    );
    const error = await api.post("/me", {}, meSchema).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(422);
    expect((error as ApiError).fieldErrors?.displayName).toEqual(["too_long"]);
  });

  it("parses a 204 as undefined", async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
    await expect(api.delete("/me", undefined, z.undefined())).resolves.toBeUndefined();
    expect(fetchMock.mock.calls[0]![1]?.method).toBe("DELETE");
  });
});
