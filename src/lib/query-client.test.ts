import { describe, expect, it } from "vitest";
import { ApiError } from "./errors";
import { makeQueryClient } from "./query-client";

const client = makeQueryClient();
const retry = client.getDefaultOptions().queries?.retry as (
  count: number,
  error: unknown,
) => boolean;

describe("makeQueryClient", () => {
  it("keeps data fresh for 30 seconds", () => {
    expect(client.getDefaultOptions().queries?.staleTime).toBe(30_000);
  });

  it("never retries a 4xx", () => {
    expect(retry(0, new ApiError({ status: 404 }))).toBe(false);
  });

  it("retries a 5xx", () => {
    expect(retry(0, new ApiError({ status: 503 }))).toBe(true);
  });

  it("stops after 3 attempts", () => {
    expect(retry(2, new Error())).toBe(true);
    expect(retry(3, new Error())).toBe(false);
  });
});
