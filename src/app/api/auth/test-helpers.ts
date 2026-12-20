import { NextRequest } from "next/server";
import type { UpstreamSession } from "@/server/auth-api";

export const APP = "http://localhost:3000";

export function authRequest(
  path: string,
  body: unknown = {},
  { origin = APP, cookie }: { origin?: string; cookie?: string } = {},
) {
  const headers: Record<string, string> = { origin, "content-type": "application/json" };
  if (cookie) headers.cookie = cookie;
  return new NextRequest(`${APP}${path}`, { method: "POST", headers, body: JSON.stringify(body) });
}

export const upstreamSession: UpstreamSession = {
  accessToken: "access-1",
  refreshToken: "refresh-1",
  expiresIn: 300,
  refreshExpiresIn: 86_400,
  user: { id: "u1", displayName: "Demo", email: "demo@example.com" },
};
