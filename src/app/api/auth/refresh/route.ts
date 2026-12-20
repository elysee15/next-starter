import { NextResponse, type NextRequest } from "next/server";
import { logger } from "@/lib/logger";
import { refreshUpstream, toClientSession, UpstreamAuthError } from "@/server/auth-api";
import { authError, authJson } from "@/server/auth-responses";
import { clearSessionCookies, readRefreshToken, setSessionCookies } from "@/server/cookies";
import { isTrustedAuthRequest } from "@/server/origin-check";

function expired(): NextResponse {
  const res = authError("session_expired", 401);
  clearSessionCookies(res);
  return res;
}

export async function POST(req: NextRequest) {
  if (!isTrustedAuthRequest(req)) return authError("forbidden_origin", 403);

  const refreshToken = readRefreshToken(req);
  if (!refreshToken) return expired();

  try {
    const session = await refreshUpstream(refreshToken);
    const res = authJson(toClientSession(session, Date.now()));
    setSessionCookies(res, session.refreshToken, session.refreshExpiresIn);
    return res;
  } catch (error) {
    const status = error instanceof UpstreamAuthError ? error.status : undefined;
    if (status === 400 || status === 401) return expired();
    // Keep the cookies: the session may still be valid once the API is back.
    logger.error("refresh upstream failed", { status, error: String(error) });
    return authError("upstream_unavailable", 503);
  }
}
