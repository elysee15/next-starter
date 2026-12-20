import type { NextRequest } from "next/server";
import { credentialsSchema } from "@/lib/auth/session-schema";
import { logger } from "@/lib/logger";
import { loginUpstream, toClientSession, UpstreamAuthError } from "@/server/auth-api";
import { authError, authJson } from "@/server/auth-responses";
import { setSessionCookies } from "@/server/cookies";
import { isTrustedAuthRequest } from "@/server/origin-check";

export async function POST(req: NextRequest) {
  if (!isTrustedAuthRequest(req)) return authError("forbidden_origin", 403);

  const input = credentialsSchema.safeParse(await req.json().catch(() => undefined));
  if (!input.success) return authError("invalid_request", 400);

  try {
    const session = await loginUpstream(input.data);
    const res = authJson(toClientSession(session, Date.now()));
    setSessionCookies(res, session.refreshToken, session.refreshExpiresIn);
    return res;
  } catch (error) {
    const status = error instanceof UpstreamAuthError ? error.status : undefined;
    if (status === 400 || status === 401) return authError("invalid_credentials", 401);
    if (status === 429) return authError("too_many_requests", 429);
    logger.error("login upstream failed", { status, error: String(error) });
    return authError("upstream_unavailable", 502);
  }
}
