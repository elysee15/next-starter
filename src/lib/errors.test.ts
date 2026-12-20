import { describe, expect, it } from "vitest";
import { ApiError, errorMessageKey, normalizeApiError } from "./errors";

describe("normalizeApiError", () => {
  it("reads code and fieldErrors from a well-formed body", () => {
    const error = normalizeApiError(422, {
      code: "invalid_request",
      fieldErrors: { email: ["taken"] },
    });
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(422);
    expect(error.code).toBe("invalid_request");
    expect(error.fieldErrors?.email?.[0]).toBe("taken");
  });

  it("keeps only the status when the body is not the expected shape", () => {
    const error = normalizeApiError(500, "<html>");
    expect(error.status).toBe(500);
    expect(error.code).toBeUndefined();
  });
});

describe("errorMessageKey", () => {
  it("uses the code when it is known", () => {
    expect(errorMessageKey(new ApiError({ status: 401, code: "invalid_credentials" }))).toBe(
      "errors.invalid_credentials",
    );
  });

  it("falls back to the HTTP status for an unknown code", () => {
    expect(errorMessageKey(new ApiError({ status: 404, code: "weird" }))).toBe("errors.http.404");
  });

  it("falls back to unknown for an unmapped status", () => {
    expect(errorMessageKey(new ApiError({ status: 418 }))).toBe("errors.unknown");
  });

  it("returns unknown for a non-API error", () => {
    expect(errorMessageKey(new Error())).toBe("errors.unknown");
  });
});
