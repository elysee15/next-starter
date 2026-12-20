import "server-only";
import type { NextRequest, NextResponse } from "next/server";
import { env } from "@/env";

export const REFRESH_COOKIE =
  env.NODE_ENV === "production" ? "__Secure-refresh_token" : "refresh_token";
// Not sensitive: only drives the proxy redirects. Forging it reveals an empty shell.
export const AUTH_HINT_COOKIE = "auth_hint";

const REFRESH_PATH = "/api/auth";

export function setSessionCookies(res: NextResponse, refreshToken: string, maxAgeSec: number) {
  res.cookies.set(REFRESH_COOKIE, refreshToken, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    path: REFRESH_PATH,
    maxAge: maxAgeSec,
  });
  res.cookies.set(AUTH_HINT_COOKIE, "1", {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: maxAgeSec,
  });
}

export function clearSessionCookies(res: NextResponse) {
  res.cookies.set(REFRESH_COOKIE, "", {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    path: REFRESH_PATH,
    maxAge: 0,
  });
  res.cookies.set(AUTH_HINT_COOKIE, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
}

export function readRefreshToken(req: NextRequest): string | undefined {
  return req.cookies.get(REFRESH_COOKIE)?.value || undefined;
}
