import { type NextRequest, NextResponse } from "next/server";
import createMiddleware from "next-intl/middleware";
import { env } from "@/env";
import { routing } from "@/i18n/routing";
import { buildCsp } from "@/lib/csp";
import { AUTH_HINT_COOKIE } from "@/server/cookies";

const PUBLIC_PATHS = ["/login"];
const LOGIN_PATH = "/login";

const handleI18nRouting = createMiddleware(routing);
const apiOrigin = new URL(env.NEXT_PUBLIC_API_URL).origin;
const https = new URL(env.NEXT_PUBLIC_APP_URL).protocol === "https:";

function splitLocale(pathname: string) {
  const [, first, ...rest] = pathname.split("/");
  const prefixed = routing.locales.find((locale) => locale === first);
  if (!prefixed) return { prefix: "", path: pathname };
  return { prefix: `/${prefixed}`, path: `/${rest.join("/")}` };
}

function redirectTo(req: NextRequest, pathname: string, search = "") {
  const url = req.nextUrl.clone();
  url.pathname = pathname;
  url.search = search;
  return NextResponse.redirect(url);
}

export default function proxy(req: NextRequest): NextResponse {
  const { prefix, path } = splitLocale(req.nextUrl.pathname);
  const isPublic = PUBLIC_PATHS.includes(path.replace(/\/$/, "") || "/");
  // Only a hint: the real check is the access token the API requires.
  const hasHint = req.cookies.get(AUTH_HINT_COOKIE)?.value === "1";

  if (!isPublic && !hasHint) {
    const target = `${req.nextUrl.pathname}${req.nextUrl.search}`;
    const search = path === "/" ? "" : `?callbackUrl=${encodeURIComponent(target)}`;
    return redirectTo(req, `${prefix}${LOGIN_PATH}`, search);
  }
  if (isPublic && hasHint) return redirectTo(req, prefix || "/");

  const nonce = btoa(crypto.randomUUID());
  const csp = buildCsp(nonce, { dev: env.NODE_ENV === "development", apiOrigin, https });
  // next-intl copies the request headers into NextResponse.next({ request }), so Next sees the nonce.
  req.headers.set("x-nonce", nonce);
  req.headers.set("Content-Security-Policy", csp);

  const res = handleI18nRouting(req);
  res.headers.set("Content-Security-Policy", csp);
  return res;
}

export const config = {
  // api/auth never goes through the proxy; nor do Next internals and static files.
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
