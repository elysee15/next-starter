# Threat model: next-starter (standalone)

<!-- threat-model-format: 1 -->

> First draft written by an agent from the code and docs on branch `feat/standalone-starter`.
> No owner has reviewed it yet. Statements marked `(assumed)` are not in the repository and need checking.

## System

A Next.js 16 App Router starter (React 19, TypeScript) for a web app that consumes an external API.
Next renders a shell with no protected data and runs three auth Route Handlers (`/api/auth/login`,
`/refresh`, `/logout`) that relay to the external auth API and hold the refresh token in an httpOnly cookie.
The browser calls the external API directly with an access token kept in memory.
It ships as a Docker image (`output: "standalone"`, `node server.js`, user `node`) or on Vercel. The operator
of each project deploys it on the internet over HTTPS (assumed), with one instance or several stateless ones (assumed).
Not shipped: `e2e/` (mock API on port 4010, Playwright), `*.test.ts(x)`, `*.stories.tsx`, `.storybook/`, `scripts/`, `docs/`.

## Principals

- P1 Anonymous internet user: anyone who can reach the app. Controls: URL path and query (including
  `callbackUrl`), request headers (`Origin`, `Content-Type`, `Host`), request bodies to `/api/auth/*`, the cookies
  they send (including a forged `auth_hint`). Trusted for: nothing.
- P2 Cross-site page: a page on another origin that a signed-in user visits. Controls: navigations, form
  posts and simple requests that the victim's browser sends with the victim's cookies. Trusted for: nothing.
- P3 Authenticated user: holds a refresh cookie and an in-memory access token. Controls: login credentials,
  profile fields sent to the API (`displayName`), the tabs they open. Trusted for: their own data, as the API allows.
- P4 External API: the auth and data API at `API_URL` / `NEXT_PUBLIC_API_URL`. Controls: auth responses
  (tokens, `expiresIn`, `refreshExpiresIn`, `user`), data and error bodies. Trusted for: authentication and every
  authorization decision ("la vraie barrière reste l'API", spec §8.3); its responses are still validated by Zod.
- P5 Operator: builds and deploys the image. Controls: `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_API_URL` (build args),
  `API_URL`, `LOG_LEVEL`, TLS and the reverse proxy in front (assumed). Trusted for: everything.
- P6 Maintainers, contributors and dependency publishers: code, npm packages in `bun.lock`, GitHub Actions.
  Pull requests run CI with a read-only token. Trusted for: maintainers fully; packages and actions through the
  lockfile, SHA pins and `bun audit`.

## Assets

- A1 Refresh token: long-lived; whoever holds it gets new access tokens, i.e. a persistent account takeover.
- A2 Access token: short-lived (5–15 min recommended, README); calls the API as the user until it expires.
- A3 User credentials: email and password that pass through `/api/auth/login` to the API.
- A4 User data returned by the API and held in the TanStack Query cache in the browser.
- A5 Script integrity of the app origin: code running there can read A2 and act as the user.
- A6 Build and CI pipeline: the image, the client bundle (where `NEXT_PUBLIC_*` values are inlined) and CI runs.

## Wanted

- W1 A refresh or access token becomes readable outside its intended place: a response body, JS-readable
  storage or cookie, a log line, a cache, or a request to an origin other than the API. Where: S1, S3, S4.
  Why: A1/A2 are the whole session. (assumed order)
- W2 A cross-site page or another origin makes an auth route log in, refresh, or log out the victim, or reads
  a session from it. Where: S1. Why: the routes act on the ambient refresh cookie. (assumed)
- W3 Script execution in the app origin: CSP bypass, nonce reuse or leak, unsafe HTML rendering of API data,
  a third-party script. Where: S2, S3. Why: XSS reads the in-memory token (ADR 0003). (assumed)
- W4 Open redirect through `callbackUrl` or the proxy redirects. Where: S2, S3. Why: phishing after a real login. (assumed)
- W5 Session confusion: one user's cached data or token visible after logout or to another user of the same
  browser, refresh rotation that revives a logged-out session, cookies not cleared. Where: S1, S3. (assumed)
- W6 A secret or server-only value reaches the client bundle or the image, or CI runs untrusted code with write
  access. Where: S4. (assumed)

## Not wanted

- N1 Missing rate limiting or brute-force protection on `/api/auth/*`.
  Reason: handled elsewhere (the external API). Source: spec §8.3 "Rate limiting : délégué à l'API externe", README.
- N2 Style injection (CSS selector exfiltration, defacement) allowed by `style-src 'unsafe-inline'`.
  Reason: accepted risk. Source: `docs/decisions/0012-style-src-unsafe-inline.md`.
- N3 Forging the `auth_hint` cookie to reach the protected shell without a session.
  Reason: accepted; it only drives redirects and the shell holds no data. Source: `docs/decisions/0004-cookie-refresh-opaque.md`, spec §8.3.

## Validation

- V1 A finding names the request, the principal (P1–P4) that sends it, and the path from the entry point
  (route handler, proxy, component) to the sink, with file and symbol. (assumed)
- V2 A CSRF finding shows a request that a page on another origin can make a browser send and that passes
  `isTrustedAuthRequest`. (assumed)
- V3 A token-exposure finding shows where A1 or A2 becomes readable: the storage key, log line, response field
  or outgoing request. (assumed)
- V4 Checks in this repo: `bun run test` (route, origin-check, cookies, callback-url, csp, proxy, logger unit tests);
  `bun run test:e2e` when auth, proxy or CSP change (`e2e/auth.spec.ts` checks the CSP nonce and that no token is
  readable from storage or `document.cookie`). Source: `docs/agents/recipes/review-pr.md`.

## Surfaces

### S1 Auth route handlers

- paths: `src/app/api/auth/*/route.ts`, `src/server/*.ts`
- reached by: P1, P2, P3; P4 through upstream responses
- input: request `Origin`, `Content-Type`, JSON body (email, password), the refresh cookie; upstream auth
  responses (tokens, lifetimes, user).
- invariants:
  - I1 Every handler returns 403 unless `Origin` equals the origin of `NEXT_PUBLIC_APP_URL` and `Content-Type`
    starts with `application/json`, before it reads the body or the cookie. Enforced: `src/server/origin-check.ts`
    `isTrustedAuthRequest`, first line of `POST` in each `src/app/api/auth/*/route.ts`.
  - I2 The login body is parsed by `credentialsSchema` before it is sent upstream. Enforced:
    `src/app/api/auth/login/route.ts` `POST`, `src/lib/auth/session-schema.ts` `credentialsSchema`.
  - I3 Upstream sessions are validated by `upstreamSessionSchema`; the browser receives only
    `{ accessToken, expiresAt, user }`, never the refresh token. Enforced: `src/server/auth-api.ts`
    `parseSession`, `toClientSession`.
  - I4 The refresh cookie is `httpOnly`, `Secure`, `SameSite=Strict`, `Path=/api/auth`, prefixed `__Secure-`
    in production; logout and a 400/401 refresh clear both cookies. Enforced: `src/server/cookies.ts`
    `setSessionCookies`, `clearSessionCookies`, `REFRESH_COOKIE`; `src/app/api/auth/refresh/route.ts` `expired`.
  - I5 Every auth response carries `Cache-Control: no-store`. Enforced: `src/server/auth-responses.ts` `authJson`, `authEmpty`.
  - I6 Upstream 400/401 at login become one generic `invalid_credentials`; other failures return a fixed code,
    never the upstream body. Enforced: `src/app/api/auth/login/route.ts` `POST`, `src/server/auth-responses.ts` `authError`.
  - I7 Upstream calls go to a fixed path under `API_URL` with a 10 s timeout. Enforced: `src/server/auth-api.ts` `post`.
- sinks: `fetch` to `API_URL`, `Set-Cookie`, `logger.error`/`warn` with the error string.

### S2 Proxy, CSP and rendered pages

- paths: `src/proxy.ts`, `src/lib/csp.ts`, `src/app/**/*.tsx`, `src/i18n/*.ts`, `next.config.ts`
- reached by: P1, P3
- input: URL path and query, locale segment, `auth_hint` cookie, request headers.
- invariants:
  - I8 Every page response that matches the proxy carries a CSP built with a fresh random nonce:
    `script-src 'self' 'nonce-…' 'strict-dynamic'`, `'unsafe-eval'` only when `NODE_ENV` is `development`,
    `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`. Enforced:
    `src/proxy.ts` `proxy`, `src/lib/csp.ts` `buildCsp`.
  - I9 `connect-src` allows only `'self'` and the origin of `NEXT_PUBLIC_API_URL`. Enforced: `src/lib/csp.ts`
    `buildCsp`, `src/proxy.ts` `apiOrigin`.
  - I10 No `dangerouslySetInnerHTML`. Enforced: `oxlint.config.ts` rule `react/no-danger`.
  - I11 The locale is checked against `routing.locales` before messages load or the layout renders.
    Enforced: `src/i18n/request.ts` `hasLocale`, `src/app/[locale]/layout.tsx` `LocaleLayout` (`notFound`).
  - I13 All responses send `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`
    and a restrictive `Permissions-Policy`. Enforced: `next.config.ts` `securityHeaders`.
- sinks: HTTP redirects, the CSP header, the nonce passed to Next through `x-nonce`, the dynamic import of
  `messages/<locale>.json`.

### S3 Browser auth client, API client and features

- paths: `src/lib/auth/**`, `src/lib/api-client.ts`, `src/lib/errors.ts`, `src/features/**`
- reached by: P1 (`callbackUrl`), P3, P4 (API data and error bodies), other tabs of the same origin (`BroadcastChannel`)
- input: `callbackUrl` query, API JSON responses and error bodies, `/api/auth/*` responses, form values.
- invariants:
  - I14 The access token lives only in a module variable; `localStorage` and `sessionStorage` are lint errors
    under `src/lib/auth/`. Enforced: `src/lib/auth/token-store.ts` `setSession`, `getAccessToken`;
    `oxlint.config.ts` `no-restricted-globals`.
  - I15 The Bearer token is sent only to `NEXT_PUBLIC_API_URL`, with `credentials: "omit"`.
    Enforced: `src/lib/api-client.ts` `send`, `baseUrl`.
  - I16 Every API and auth-route response is parsed by a Zod schema before use. Enforced:
    `src/lib/api-client.ts` `request`, `src/lib/auth/refresh.ts` `doRefresh`, `src/lib/auth/auth-provider.tsx` `login`.
  - I17 `callbackUrl` passes `safeCallbackUrl` (leading `/`, not `//`, no `\` or control characters) before
    navigation. Enforced: `src/lib/auth/callback-url.ts` `safeCallbackUrl`, `src/features/auth/hooks/use-login.ts`.
  - I18 Users see an i18n key, never the raw API error message. Enforced: `src/lib/errors.ts` `errorMessageKey`.
  - I19 Clearing the session clears the query cache; logout is broadcast to other tabs; refresh is serialized
    across tabs. Enforced: `src/lib/auth/auth-provider.tsx` `AuthProvider`, `logout`; `src/lib/auth/refresh.ts` `withLock`, `refreshSession`.
- sinks: `fetch` with `Authorization`, `router.replace`, React rendering of API data, the query cache.

### S4 Configuration, build and CI

- paths: `src/env.ts`, `.env.example`, `Dockerfile`, `.dockerignore`, `.github/workflows/*.yml`, `.github/dependabot.yml`, `package.json`, `bun.lock`
- reached by: P5, P6
- input: environment variables and build args, dependency versions, pull request code run in CI.
- invariants:
  - I20 Environment values are validated by Zod at start and build; only `NEXT_PUBLIC_*` are client-side, and
    `process.env` is a lint error outside `src/env.ts`. Enforced: `src/env.ts` `env`; `oxlint.config.ts` `node/no-process-env`.
  - I21 Server modules import `server-only`, and lint forbids importing `src/server` outside `src/app/api/**` and
    `src/proxy.ts`. Enforced: `src/server/*.ts` `import "server-only"`; `oxlint.config.ts` `NO_SERVER`.
  - I22 The image runs as `node`, contains only the standalone output, and `.env*` (except `.env.example`)
    never enters the build context. Enforced: `Dockerfile` `USER node`; `.dockerignore`.
  - I23 CI has `permissions: contents: read`, pins actions by SHA, installs with `--frozen-lockfile` and fails
    on high advisories. Enforced: `.github/workflows/ci.yml` job `check`.
- sinks: the client bundle, the container image, CI runners.

## Global invariants

- G1 The refresh token never reaches browser JavaScript: it is only in the httpOnly cookie and in server-to-API
  bodies. Enforced: `src/server/auth-api.ts` `toClientSession`, `src/lib/auth/session-schema.ts` `clientSessionSchema`, `src/server/cookies.ts` `setSessionCookies`.
- G2 Log context keys matching `password|token|authorization|cookie|secret` are redacted, and `console.*` is a
  lint error outside the logger. Enforced: `src/lib/logger.ts` `redact`; `oxlint.config.ts` `no-console`.
