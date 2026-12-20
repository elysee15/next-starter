import { NextRequest, NextResponse } from "next/server";
import { describe, expect, it } from "vitest";
import {
  AUTH_HINT_COOKIE,
  clearSessionCookies,
  readRefreshToken,
  REFRESH_COOKIE,
  setSessionCookies,
} from "./cookies";

describe("session cookies", () => {
  it("uses the unprefixed refresh cookie name outside production", () => {
    expect(REFRESH_COOKIE).toBe("refresh_token");
    expect(AUTH_HINT_COOKIE).toBe("auth_hint");
  });

  it("sets an httpOnly strict refresh cookie scoped to /api/auth and a lax hint cookie", () => {
    const res = NextResponse.json({});
    setSessionCookies(res, "r1", 3600);

    expect(res.cookies.get(REFRESH_COOKIE)).toMatchObject({
      value: "r1",
      httpOnly: true,
      secure: true,
      sameSite: "strict",
      path: "/api/auth",
      maxAge: 3600,
    });
    expect(res.cookies.get(AUTH_HINT_COOKIE)).toMatchObject({
      value: "1",
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 3600,
    });
  });

  it("expires both cookies on clear", () => {
    const res = NextResponse.json({});
    clearSessionCookies(res);
    expect(res.cookies.get(REFRESH_COOKIE)).toMatchObject({ maxAge: 0, path: "/api/auth" });
    expect(res.cookies.get(AUTH_HINT_COOKIE)).toMatchObject({ maxAge: 0, path: "/" });
  });

  it("reads the refresh token from the request", () => {
    const req = new NextRequest("http://localhost:3000/api/auth/refresh", {
      headers: { cookie: `${REFRESH_COOKIE}=abc` },
    });
    expect(readRefreshToken(req)).toBe("abc");
    expect(
      readRefreshToken(new NextRequest("http://localhost:3000/api/auth/refresh")),
    ).toBeUndefined();
  });
});
