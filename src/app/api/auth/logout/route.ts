import type { NextRequest } from "next/server";
import { logger } from "@/lib/logger";
import { logoutUpstream } from "@/server/auth-api";
import { authEmpty, authError } from "@/server/auth-responses";
import { clearSessionCookies, readRefreshToken } from "@/server/cookies";
import { isTrustedAuthRequest } from "@/server/origin-check";

export async function POST(req: NextRequest) {
  if (!isTrustedAuthRequest(req)) return authError("forbidden_origin", 403);

  const refreshToken = readRefreshToken(req);
  if (refreshToken) {
    // Best effort: the local session ends whatever the API says.
    await logoutUpstream(refreshToken).catch((error: unknown) =>
      logger.warn("logout upstream failed", { error: String(error) }),
    );
  }
  const res = authEmpty();
  clearSessionCookies(res);
  return res;
}
