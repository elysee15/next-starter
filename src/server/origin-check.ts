import "server-only";
import { env } from "@/env";

const appOrigin = new URL(env.NEXT_PUBLIC_APP_URL).origin;

// CSRF guard for the auth routes: same origin as the app, and a JSON body
// (a cross-site HTML form cannot send application/json without a CORS preflight).
export function isTrustedAuthRequest(req: Request): boolean {
  const origin = req.headers.get("origin");
  const contentType = req.headers.get("content-type") ?? "";
  return origin === appOrigin && contentType.toLowerCase().startsWith("application/json");
}
