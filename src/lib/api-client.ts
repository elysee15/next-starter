import type { z } from "zod";
import { env } from "@/env";
import { refreshSession } from "./auth/refresh";
import { clearSession, getAccessToken } from "./auth/token-store";
import { InvalidApiResponseError, normalizeApiError } from "./errors";

const TIMEOUT_MS = 10_000;
const baseUrl = env.NEXT_PUBLIC_API_URL.replace(/\/$/, "");

type Method = "GET" | "POST" | "PATCH" | "DELETE";

async function readBody(res: Response): Promise<unknown> {
  const text = await res.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function send(method: Method, path: string, body: unknown): Promise<Response> {
  const headers = new Headers();
  const token = getAccessToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (body !== undefined) headers.set("Content-Type", "application/json");

  return fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: "omit",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}

// On 401: refresh once (errors propagate), then replay once with the new token.
async function sendWithReplay(method: Method, path: string, body: unknown): Promise<Response> {
  const first = await send(method, path, body);
  if (first.status !== 401) return first;
  if (!(await refreshSession())) return first;
  const second = await send(method, path, body);
  if (second.status === 401) clearSession();
  return second;
}

async function request<T>(
  method: Method,
  path: string,
  schema: z.ZodType<T>,
  body?: unknown,
): Promise<T> {
  const res = await sendWithReplay(method, path, body);

  const data = res.status === 204 ? undefined : await readBody(res);
  if (!res.ok) throw normalizeApiError(res.status, data);

  const parsed = schema.safeParse(data);
  if (!parsed.success) throw new InvalidApiResponseError(parsed.error.issues);
  return parsed.data;
}

export const api = {
  get: <T>(path: string, schema: z.ZodType<T>) => request("GET", path, schema),
  post: <T>(path: string, body: unknown, schema: z.ZodType<T>) =>
    request("POST", path, schema, body),
  patch: <T>(path: string, body: unknown, schema: z.ZodType<T>) =>
    request("PATCH", path, schema, body),
  delete: <T>(path: string, body: unknown, schema: z.ZodType<T>) =>
    request("DELETE", path, schema, body),
};
