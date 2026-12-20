import "server-only";
import { z } from "zod";
import { env } from "@/env";
import { InvalidApiResponseError } from "@/lib/errors";
import { authUserSchema, type ClientSession, type Credentials } from "@/lib/auth/session-schema";

// THE file to adapt to a project's auth API (docs/agents/recipes/adapt-auth-contract.md).
// Reference contract: spec §8.3. Durations are in seconds.

export const upstreamSessionSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  expiresIn: z.number().positive(),
  refreshExpiresIn: z.number().positive(),
  user: authUserSchema,
});
export type UpstreamSession = z.infer<typeof upstreamSessionSchema>;

export class UpstreamAuthError extends Error {
  status: number;

  constructor(status: number) {
    super(`Auth API responded ${status}`);
    this.name = "UpstreamAuthError";
    this.status = status;
  }
}

const TIMEOUT_MS = 10_000;

async function post(path: string, body: unknown): Promise<Response> {
  let res: Response;
  try {
    // API_URL is read per call: next build imports this module without runtime env.
    res = await fetch(`${env.API_URL.replace(/\/$/, "")}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
  } catch {
    // Network error or timeout: the API is unreachable.
    throw new UpstreamAuthError(503);
  }
  if (!res.ok) throw new UpstreamAuthError(res.status);
  return res;
}

async function parseSession(res: Response): Promise<UpstreamSession> {
  const body: unknown = await res.json().catch(() => undefined);
  const parsed = upstreamSessionSchema.safeParse(body);
  if (!parsed.success) throw new InvalidApiResponseError(parsed.error.issues);
  return parsed.data;
}

export async function loginUpstream(input: Credentials): Promise<UpstreamSession> {
  return parseSession(await post("/auth/login", input));
}

export async function refreshUpstream(refreshToken: string): Promise<UpstreamSession> {
  return parseSession(await post("/auth/refresh", { refreshToken }));
}

export async function logoutUpstream(refreshToken: string): Promise<void> {
  await post("/auth/logout", { refreshToken });
}

export function toClientSession(s: UpstreamSession, now: number): ClientSession {
  return { accessToken: s.accessToken, expiresAt: now + s.expiresIn * 1000, user: s.user };
}
