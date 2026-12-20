import { z } from "zod";

export const KNOWN_ERROR_CODES = [
  "invalid_credentials",
  "too_many_requests",
  "upstream_unavailable",
  "session_expired",
  "forbidden_origin",
  "invalid_request",
] as const;

const MAPPED_STATUSES = [400, 401, 403, 404, 409, 422, 429, 500, 502, 503] as const;

type ApiErrorInit = {
  status: number;
  code?: string;
  message?: string;
  fieldErrors?: Record<string, string[]>;
};

export class ApiError extends Error {
  status: number;
  code?: string;
  fieldErrors?: Record<string, string[]>;

  constructor({ status, code, message, fieldErrors }: ApiErrorInit) {
    super(message ?? `API error ${status}`);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

export class InvalidApiResponseError extends Error {
  issues: z.core.$ZodIssue[];

  constructor(issues: z.core.$ZodIssue[]) {
    super("The API response does not match the expected schema");
    this.name = "InvalidApiResponseError";
    this.issues = issues;
  }
}

// Expected error body from the external API (spec §8.2). Only this changes if a project's API differs.
const apiErrorBodySchema = z.object({
  code: z.string().optional(),
  message: z.string().optional(),
  fieldErrors: z.record(z.string(), z.array(z.string())).optional(),
});

export function normalizeApiError(status: number, body: unknown): ApiError {
  const parsed = apiErrorBodySchema.safeParse(body);
  return new ApiError(parsed.success ? { status, ...parsed.data } : { status });
}

export function errorMessageKey(error: unknown): string {
  if (!(error instanceof ApiError)) return "errors.unknown";
  if (error.code && (KNOWN_ERROR_CODES as readonly string[]).includes(error.code)) {
    return `errors.${error.code}`;
  }
  if ((MAPPED_STATUSES as readonly number[]).includes(error.status)) {
    return `errors.http.${error.status}`;
  }
  return "errors.unknown";
}
