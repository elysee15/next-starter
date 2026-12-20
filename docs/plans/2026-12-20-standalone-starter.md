# Next Starter Standalone — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** construire le starter Next.js standalone décrit par la spec : app qui consomme une API externe, auth par 3 Route Handlers + refresh token `httpOnly` + access token en mémoire, CSP nonce, architecture par feature vérifiée par Oxlint, tests, i18n, docs agents.

**Architecture :** Next 16 App Router sous Node 26, Bun comme gestionnaire de paquets. Le navigateur appelle l'API externe directement (`lib/api-client`, Bearer en mémoire). Next ne sert que le rendu et `/api/auth/{login,refresh,logout}`. Le code métier vit dans `src/features/<f>/{components,hooks,api,models}` ; les couches communes sont à plat dans `src/`.

**Tech Stack :** Next 16.5, React 19.3 (Compiler), TypeScript ~5.9, TanStack Query 5.108, Zod 4.6, react-hook-form 7.94, Tailwind 4.3, shadcn 4.24, Storybook 11, next-intl 4.17, date-fns 4.4, @t3-oss/env-nextjs 0.13, Vitest 5.1 (Browser Mode Playwright), Playwright 1.66, Oxlint 1.98, oxfmt 0.83, hk 2.18, commitlint 21.3.

**Spec :** `docs/specs/2026-12-20-standalone-starter-design.md` (validée le 2026-12-20). L'exécutant lit la spec **et** ce plan. En cas de conflit, la spec l'emporte, sauf pour les points marqués « décision du plan ».

## Global Constraints

- Versions : celles du §6 de la spec, figées en `^majeur.mineur` ; `typescript@~5.9` ; `"packageManager": "bun@1.4.4"` ; `.nvmrc` = `26`.
- Dépendances : uniquement celles du §7. Seul ajout du plan : `babel-plugin-react-compiler` (dev), requis par `reactCompiler: true` (React Compiler, §6). Toute autre dépendance = arrêter et demander.
- `import { z } from "zod"`, jamais `zod/v4`. Pas de `dayjs`, `moment`, `luxon`, `axios`.
- Aucun `index.ts` de réexport. Fichiers et dossiers en kebab-case. Exports nommés, sauf `page`/`layout`/`route` (conventions Next).
- `process.env` uniquement dans `src/env.ts` et les fichiers de config. `console.*` uniquement dans `src/lib/logger.ts`.
- Code en anglais, textes utilisateur via i18n (`fr` par défaut, `en`), docs en français.
- Tokens : jamais dans `localStorage`, `sessionStorage` ni un cookie lisible par JS. Jamais de token ni de mot de passe dans les logs.
- Commits : Conventional Commits, en-tête ≤ 100 caractères, pas de ligne d'attribution.
- Tests : `*.test.ts` (Vitest `unit`, node), `*.browser.test.ts(x)` (Vitest `browser`), `e2e/*.spec.ts` (Playwright). Lancer avec `bun run test`, **jamais** `bun test` (c'est le runner de Bun, pas Vitest).

## Review Focus

1. **Le refresh échoue alors que le cookie `auth_hint` est encore là** (API en panne au chargement). Attendu : l'utilisateur arrive une fois sur `/login`, sans boucle `/` ↔ `/login`. Décision du plan : sur un échec de refresh autre que 401, `AuthProvider` appelle `POST /api/auth/logout` (qui efface les deux cookies) avant de passer en `anonymous`. Test → Task 14.
2. **L'onglet se réveille après expiration** (portable en veille, timer en retard). Attendu : renouvellement immédiat, pas de 401 visible. `msUntilRefresh` renvoie `0` si l'échéance est passée. Test → Task 12 ; le rejeu sur 401 couvre le reste.
3. **`callbackUrl` malveillant** (`//evil.com`, `/\evil.com`, `https://evil.com`, `%2F%2Fevil.com`, `javascript:…`). Attendu : redirection vers `/`. Test → Task 14.
4. **401 après un refresh réussi, ou refresh en échec pendant le rejeu.** Attendu : un seul rejeu, jamais de boucle ; logout local, puis `ApiError` 401. Test → Task 12.
5. **L'API d'auth répond 429, 5xx, ne répond pas, ou renvoie une forme inattendue.** Attendu : pas de « identifiants invalides » trompeur. 429 → `too_many_requests`, 5xx/timeout/forme invalide → 502 `upstream_unavailable` au login et 503 au refresh, **sans effacer les cookies** au refresh. Test → Task 11.

---

## Carte des fichiers

| Fichier | Responsabilité | Task |
|---|---|---|
| `package.json`, `tsconfig.json`, `.nvmrc`, `.gitignore`, `vitest.config.ts` | Scaffold, scripts, projet Vitest `unit` | 1, 3, 13, 17 |
| `.oxlintrc.json` ou `oxlint.config.ts`, `scripts/lint-rules.test.ts`, `scripts/lint-fixtures/**` | Frontières (§4.1) + preuve qu'elles cassent | 2 |
| `.oxfmtrc.json`, `hk.pkl`, `commitlint.config.ts`, `.github/workflows/ci.yml` | Qualité, hooks, CI | 3, 19 |
| `src/env.ts`, `next.config.ts`, `.env.example`, `.env.e2e` | Env typé, en-têtes, standalone | 4 |
| `src/lib/{errors,logger,dates,utils}.ts` | Utilitaires purs | 5 |
| `src/i18n/{routing,navigation,request}.ts`, `messages/{fr,en}.json`, `src/global.d.ts` | i18n | 6 |
| `src/server/{cookies,auth-api,origin-check}.ts`, `src/lib/auth/session-schema.ts` | Auth côté serveur | 7 |
| `src/proxy.ts` | CSP nonce + next-intl + redirections | 8 |
| `src/lib/auth/token-store.ts`, `src/lib/api-client.ts` | Token mémoire, transport | 9, 12 |
| `src/lib/query-client.ts`, `src/components/query-provider.tsx`, `e2e/mock-api.ts` | Cache, provider, API mock | 10 |
| `src/app/api/auth/{login,refresh,logout}/route.ts` | Route Handlers | 11 |
| `src/lib/auth/refresh.ts` | Renouvellement (D24) | 12 |
| `components.json`, `src/components/ui/**`, `src/app/globals.css`, `.storybook/*`, `src/app/[locale]/layout.tsx`, `error/not-found/loading/global-error` | Fondation UI | 13 |
| `src/lib/auth/{auth-provider,require-auth,callback-url}.tsx?` | État auth client | 14 |
| `src/features/auth/**`, `src/app/[locale]/(public)/login/page.tsx` | Feature login/logout | 15 |
| `src/features/profile/**`, `src/app/[locale]/(app)/{layout,page}.tsx` | Feature d'exemple | 16 |
| `playwright.config.ts`, `e2e/auth.spec.ts` | E2E + couverture | 17 |
| `AGENTS.md`, `CLAUDE.md`, `.gemini/`, `.claude/`, `docs/**`, `scripts/{map-shared,check-agent-docs}.ts`, `README.md` | Docs agents | 18 |
| `Dockerfile`, `.dockerignore`, `.github/{dependabot.yml,pull_request_template.md}` | Docker, CI finale | 19 |

**Écart avec la roadmap §15 (décision du plan) :** la fondation UI (shadcn, Storybook, projets Vitest browser) passe **avant** les composants d'auth, car le formulaire de login en dépend. Les phases restent les mêmes, l'ordre change.

---

### Task 1 : Scaffold

**Files :**
- Create : tout le scaffold `create-next-app`, `.nvmrc`, `vitest.config.ts`, `src/lib/utils.test.ts`
- Modify : `package.json`, `tsconfig.json`, `.gitignore`

**Interfaces :**
- Produces : alias `@/*` → `src/*` ; script `test` = `vitest run --project unit` ; projet Vitest `unit` (environnement node, include `src/**/*.test.ts` et `scripts/**/*.test.ts`, exclude `**/*.browser.test.*`, alias `server-only` → module vide pour que le code serveur soit testable sous node).

- [ ] **Step 1 :** dans `PROJECT/next-starter` (qui contient déjà `docs/`), lancer `bunx create-next-app@16.5 . --ts --tailwind --app --src-dir --use-bun --import-alias "@/*" --no-eslint`. Conserver `docs/`.
- [ ] **Step 2 :** dans `package.json`, mettre `"packageManager": "bun@1.4.4"` et `"engines": { "node": ">=26" }`. Créer `.nvmrc` = `26`. Épingler `typescript@~5.9`.
- [ ] **Step 3 :** dans `tsconfig.json`, activer `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `noUnusedLocals`, `noUnusedParameters`.
- [ ] **Step 4 :** supprimer le contenu de démo de `src/app/page.tsx` et les SVG de `public/`. Ajouter `.env.local`, `coverage/`, `playwright-report/`, `test-results/` et `storybook-static/` à `.gitignore`.
- [ ] **Step 5 :** installer `vitest`, créer `vitest.config.ts` avec le projet `unit` décrit plus haut, et ajouter le script `test`.
- [ ] **Step 6 :** écrire le premier test, `src/lib/utils.test.ts` : `cn("px-2", "px-4")` vaut `"px-4"`. Créer `src/lib/utils.ts` avec `cn` (clsx + tailwind-merge ; shadcn régénérera ce même fichier à la Task 13).
- [ ] **Step 7 :** vérifier. Run : `bun run test && bun run build`. Expected : 1 test PASS ; le build réussit.
- [ ] **Step 8 :** commit.
```bash
git init -b main && git add -A && git commit -m "chore: scaffold next 16 app with bun and vitest"
git switch -c feat/standalone-starter
```

---

### Task 2 : Frontières Oxlint (règles §4.1)

**Files :**
- Create : `.oxlintrc.json` (ou `oxlint.config.ts` qui génère un override par feature ; le mécanisme est laissé au builder, §16), `scripts/lint-rules.test.ts`, `scripts/lint-fixtures/<cas>/src/**`
- Modify : `package.json` (scripts `lint`, `lint:fix`)

**Interfaces :**
- Produces : `bun lint` = `oxlint --deny-warnings` ; chaque règle §4.1 est en `error`.

Le test copie la config dans un dossier temporaire, y écrit un fichier fixture au chemin réel (`src/features/a/…`), lance `oxlint` avec ce dossier comme cwd, et vérifie le code de sortie. Les globs d'override étant relatifs à la config, le chemin compte.

- [ ] **Step 1 : écrire le test qui échoue**, `scripts/lint-rules.test.ts`. C'est un tableau de cas `{ name, file, code, expectError }` exécuté par `it.each` :

| Cas | Fichier | Code | Erreur attendue |
|---|---|---|---|
| feature → autre feature (alias) | `src/features/a/hooks/x.ts` | `import "@/features/b/api/queries"` | oui |
| feature → autre feature (relatif) | `src/features/a/hooks/x.ts` | `import "../../b/api/queries"` | oui |
| feature → elle-même (relatif) | `src/features/a/hooks/x.ts` | `import "../api/queries"` | non |
| couche commune → feature | `src/lib/x.ts` | `import "@/features/a/api/queries"` | oui |
| models impur (react) | `src/features/a/models/x.ts` | `import "react"` | oui |
| models impur (api-client) | `src/models/x/y.ts` | `import "@/lib/api-client"` | oui |
| models impur (relatif) | `src/features/a/models/x.ts` | `import "../hooks/use-x"` | oui |
| server hors app/api | `src/features/a/api/x.ts` | `import "@/server/cookies"` | oui |
| server depuis app/api | `src/app/api/auth/login/route.ts` | `import "@/server/cookies"` | non |
| process.env | `src/lib/x.ts` | `process.env.X` | oui |
| process.env dans env.ts | `src/env.ts` | `process.env.X` | non |
| import interdit | `src/lib/x.ts` | `import "axios"` (puis `dayjs`, `moment`, `luxon`, `zod/v4`) | oui |
| console | `src/lib/x.ts` | `console.log(1)` | oui |
| console dans logger | `src/lib/logger.ts` | `console.log(1)` | non |
| stockage dans lib/auth | `src/lib/auth/x.ts` | `localStorage.setItem("a","b")` (puis `sessionStorage`) | oui |
| dangerouslySetInnerHTML | `src/components/x.tsx` | `<div dangerouslySetInnerHTML={{__html:""}} />` | oui |

- [ ] **Step 2 :** Run : `bun run test scripts/lint-rules.test.ts`. Expected : FAIL (aucune config).
- [ ] **Step 3 :** écrire la config. Règles utiles : `no-restricted-imports` (paths + patterns) par override, `no-restricted-globals` (`process`, `localStorage`, `sessionStorage`), `no-console`, `react/no-danger`, plus les règles par défaut d'Oxlint. Si une feature ne peut pas être isolée par une config statique, générer un override par dossier de `src/features/*` dans `oxlint.config.ts`.
- [ ] **Step 4 :** Run : `bun run test scripts/lint-rules.test.ts && bun lint`. Expected : tous les cas PASS ; `bun lint` passe sur le repo. Exclure `scripts/lint-fixtures/**` du lint du repo.
- [ ] **Step 5 :** commit. `git add -A && git commit -m "feat: enforce architecture boundaries with oxlint"`

---

### Task 3 : Format, hooks git, commitlint, scripts, CI squelette

**Files :**
- Create : `.oxfmtrc.json`, `hk.pkl`, `commitlint.config.ts`, `.github/workflows/ci.yml`
- Modify : `package.json`

**Interfaces :**
- Produces : les scripts `format`, `format:check`, `typecheck` (`tsc --noEmit`), `prepare`, et `check` (version partielle, complétée aux Tasks 6, 17 et 18).

- [ ] **Step 1 :** installer `oxfmt`, `@commitlint/cli` et `@commitlint/config-conventional`. Dans `commitlint.config.ts` : `extends: ["@commitlint/config-conventional"]`, types `feat|fix|refactor|perf|test|docs|chore|ci|build|revert`, `header-max-length: [2, "always", 100]`.
- [ ] **Step 2 :** `hk.pkl`, conforme au §12.1 :
  - pre-commit : oxfmt `--write` (avec re-stage) puis `oxlint --fix`, sur les fichiers staged uniquement ;
  - commit-msg : commitlint ;
  - pre-push : `bun typecheck && bun run test`.
- [ ] **Step 3 :** script `prepare` : `command -v hk >/dev/null && hk install || echo "hk absent : hooks git non installés (brew install hk)"`. Il ne doit jamais échouer.
- [ ] **Step 4 :** script `check` = `bun run format:check && bun lint && bun typecheck && bun run test`.
- [ ] **Step 5 :** `ci.yml`, sur PR et sur push vers `main` :
  1. setup Bun 1.4.4 et Node 26, actions épinglées par SHA ;
  2. `bun install --frozen-lockfile` ;
  3. `bun check`.

  Les autres étapes s'ajoutent à la Task 19.
- [ ] **Step 6 :** vérifier. Run : `bun format && bun check`. Expected : vert. Si hk est installé, `git commit --allow-empty -m "bad message"` doit être refusé par commitlint.
- [ ] **Step 7 :** commit. `git add -A && git commit -m "chore: add oxfmt, hk hooks, commitlint and ci skeleton"`.

---

### Task 4 : Env typé et config Next

**Files :**
- Create : `src/env.ts`, `src/env.test.ts`, `.env.example`, `.env.e2e`
- Modify : `next.config.ts`

**Interfaces :**
- Produces : `env` avec les variables serveur `API_URL`, `LOG_LEVEL` (`debug|info|warn|error`, défaut `info`) et `NODE_ENV`, et les variables client `NEXT_PUBLIC_APP_URL` et `NEXT_PUBLIC_API_URL` (toutes en `z.url()`). Options : `emptyStringAsUndefined: true`, `skipValidation: !!process.env.SKIP_ENV_VALIDATION`.

- [ ] **Step 1 : test qui échoue**, `src/env.test.ts`. Pour chaque cas : `vi.resetModules()`, `vi.stubEnv(...)`, puis `await import("./env")`.
  - `it("rejects a non-URL NEXT_PUBLIC_API_URL")` : avec `"not-a-url"`, l'import rejette ;
  - `it("defaults LOG_LEVEL to info")` : avec un env valide sans `LOG_LEVEL`, `env.LOG_LEVEL === "info"` ;
  - `it("treats empty strings as undefined")` : `API_URL=""` rejette.
- [ ] **Step 2 :** Run : `bun run test src/env.test.ts`. Expected : FAIL (module absent).
- [ ] **Step 3 :** écrire `src/env.ts` avec `@t3-oss/env-nextjs`.
- [ ] **Step 4 :** `next.config.ts` :
  - `import "./src/env"` (validation au démarrage) ;
  - `output: "standalone"`, `reactCompiler: true` (installer `babel-plugin-react-compiler`) ;
  - `headers()` qui renvoie `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` et `Permissions-Policy: camera=(), microphone=(), geolocation=()` sur `/:path*`.

  Le plugin next-intl s'ajoute à la Task 6.
- [ ] **Step 5 :** `.env.example`, avec des commentaires : `NEXT_PUBLIC_APP_URL=http://localhost:3000`, `NEXT_PUBLIC_API_URL=http://localhost:4010`, `API_URL=http://localhost:4010`, `LOG_LEVEL=info`. `.env.e2e` a les mêmes valeurs et ne contient aucun secret.
- [ ] **Step 6 :** Run : `bun run test src/env.test.ts && bun run build`. Expected : PASS ; le build réussit avec `.env.local` copié depuis `.env.example`. Le build échoue si `NEXT_PUBLIC_API_URL` est absent.
- [ ] **Step 7 :** commit. `git commit -m "feat: add typed env and security headers"` (après `git add -A`).

---

### Task 5 : Utilitaires purs (`errors`, `logger`, `dates`)

**Files :**
- Create : `src/lib/{errors,logger,dates}.ts` et un `*.test.ts` pour chacun

**Interfaces :**
- Produces :
  - `class ApiError extends Error { status: number; code?: string; fieldErrors?: Record<string, string[]> }`, constructeur `new ApiError(init: { status: number; code?: string; message?: string; fieldErrors?: Record<string, string[]> })`
  - `class InvalidApiResponseError extends Error { issues: z.core.$ZodIssue[] }`
  - `normalizeApiError(status: number, body: unknown): ApiError` : lit `{ code?, message?, fieldErrors? }` si la forme est valide, sinon garde seulement le statut.
  - `KNOWN_ERROR_CODES = ["invalid_credentials", "too_many_requests", "upstream_unavailable", "session_expired", "forbidden_origin", "invalid_request"] as const`
  - `errorMessageKey(error: unknown): string` : renvoie `errors.<code>` si le code est connu, sinon `errors.http.<status>` pour les statuts 400, 401, 403, 404, 409, 422, 429, 500, 502 et 503, sinon `errors.unknown`.
  - `logger.{debug,info,warn,error}(message: string, context?: Record<string, unknown>): void` : écrit une ligne JSON `{ level, message, time, ...redact(context) }`. Le niveau vient de `env.LOG_LEVEL` côté serveur et vaut `warn` côté client (`typeof window`).
  - `redact(value: unknown): unknown` : remplace par `"[REDACTED]"` toute valeur dont la clé correspond à `/password|token|authorization|cookie|secret/i`, récursivement.
  - `formatDate(date: Date, pattern: string, locale: AppLocale): string` (table `{ fr, en: enUS }`) ; `parseApiDate(iso: string): Date` (`parseISO`, lève une erreur si la date est invalide). `AppLocale` est déclaré ici en `"fr" | "en"`, puis importé depuis `@/i18n/routing` à la Task 6.

- [ ] **Step 1 : tests qui échouent.**
  - `normalizeApiError(422, { code: "invalid_request", fieldErrors: { email: ["taken"] } })` renvoie `status 422`, `code "invalid_request"` et `fieldErrors.email[0] === "taken"`. `normalizeApiError(500, "<html>")` renvoie `status 500` et `code undefined`.
  - `errorMessageKey(new ApiError({ status: 401, code: "invalid_credentials" }))` vaut `"errors.invalid_credentials"` ; avec le code `"weird"` et le statut 404, `"errors.http.404"` ; avec le statut 418 sans code, `"errors.unknown"` ; `errorMessageKey(new Error())` vaut `"errors.unknown"`.
  - `redact({ email: "a", password: "p", nested: { accessToken: "t" }, headers: { Authorization: "B" } })` laisse `email` intact et remplace les trois autres par `"[REDACTED]"`.
  - Le logger écrit une seule ligne JSON parseable (`vi.spyOn(console, "log")`) et ignore `debug` au niveau `info`.
  - `formatDate(new Date("2026-12-20T10:00:00Z"), "d MMMM yyyy", "fr")` vaut `"20 décembre 2026"` (avec `TZ=UTC` dans le projet `unit`). `parseApiDate("nope")` lève une erreur.
- [ ] **Step 2 :** Run : `bun run test src/lib`. Expected : FAIL.
- [ ] **Step 3 :** implémenter les trois modules selon les signatures ci-dessus.
- [ ] **Step 4 :** Run : `bun run test src/lib && bun lint`. Expected : PASS. `console` n'est autorisé que dans `logger.ts`.
- [ ] **Step 5 :** commit. `git commit -m "feat: add error normalization, redacting logger and date helpers"` (après `git add -A`).

---

### Task 6 : i18n

**Files :**
- Create : `src/i18n/{routing,navigation,request}.ts`, `src/global.d.ts`, `messages/fr.json`, `messages/en.json`, `src/app/[locale]/layout.tsx` (minimal), `src/app/[locale]/page.tsx` (placeholder, remplacé à la Task 16)
- Modify : `next.config.ts` (plugin `createNextIntlPlugin`), `package.json` (script `i18n:check`, ajouté dans `check`), `src/lib/dates.ts` (`AppLocale` importé depuis le routing)

**Interfaces :**
- Produces :
  - `routing = defineRouting({ locales: ["fr", "en"], defaultLocale: "fr", localePrefix: "as-needed" })` ;
  - `type AppLocale = (typeof routing.locales)[number]` ;
  - `Link`, `redirect`, `usePathname` et `useRouter` via `createNavigation(routing)` ;
  - augmentation de `AppConfig` (`Locale`, `Messages` = typeof `fr.json`).
- Messages initiaux :
  - `common` (`appName`, `loading`, `retry`) ;
  - `errors.<code>` pour chaque code de `KNOWN_ERROR_CODES` ;
  - `errors.http.<status>` pour les statuts listés à la Task 5 ;
  - `errors.unknown`.

- [ ] **Step 1 :** écrire les fichiers i18n et un layout `[locale]` qui valide la locale avec `hasLocale`, sinon `notFound()`, puis monte `NextIntlClientProvider`. Le middleware est branché dans `proxy.ts` à la Task 8. D'ici là, seul `/fr` doit fonctionner.
- [ ] **Step 2 :** script `i18n:check` = `i18n-check --locales messages --source fr --format next-intl && i18n-check --locales messages --source fr --format next-intl --unused src`.
- [ ] **Step 3 :** vérifier. Run : `bun run i18n:check && bun typecheck`. Expected : vert. Une clé ajoutée seulement à `fr.json` fait échouer `i18n:check` (tester, puis annuler). Les clés `errors.*`, construites dynamiquement par `errorMessageKey`, peuvent apparaître comme inutilisées : si c'est le cas, les déclarer à l'outil plutôt que de les supprimer.
- [ ] **Step 4 :** commit. `git commit -m "feat: add next-intl routing and messages"` (après `git add -A`).

---

### Task 7 : Auth côté serveur (`cookies`, `auth-api`, `origin-check`)

**Files :**
- Create : `src/lib/auth/session-schema.ts`, `src/server/{cookies,auth-api,origin-check}.ts`, et un `*.test.ts` pour chaque module serveur

**Interfaces :**
- Produces, dans `lib/auth/session-schema.ts` (partagé par le client et le serveur) :
  - `authUserSchema = z.object({ id: z.string(), displayName: z.string(), email: z.email() })` → `AuthUser` ;
  - `credentialsSchema = z.object({ email: z.email(), password: z.string().min(1) })` → `Credentials` ;
  - `clientSessionSchema = z.object({ accessToken: z.string(), expiresAt: z.number(), user: authUserSchema })` → `ClientSession` (`expiresAt` en millisecondes epoch).
- Produces, dans `server/auth-api.ts` (`import "server-only"`, le fichier à adapter par projet) :
  - `upstreamSessionSchema` : `{ accessToken, refreshToken, expiresIn, refreshExpiresIn, user }`, durées en secondes ;
  - `loginUpstream(input: Credentials): Promise<UpstreamSession>`, `refreshUpstream(refreshToken: string): Promise<UpstreamSession>`, `logoutUpstream(refreshToken: string): Promise<void>` ;
  - `class UpstreamAuthError extends Error { status: number }`, levée sur une réponse non 2xx. Une erreur réseau ou un timeout (`AbortSignal.timeout(10_000)`) devient `UpstreamAuthError(503)`. Une forme invalide lève `InvalidApiResponseError`.
  - `toClientSession(s: UpstreamSession, now: number): ClientSession`, avec `expiresAt = now + expiresIn * 1000`.
- Produces, dans `server/cookies.ts` :
  - `REFRESH_COOKIE` = `"__Secure-refresh_token"` en production, sinon `"refresh_token"` ;
  - `AUTH_HINT_COOKIE = "auth_hint"` ;
  - `setSessionCookies(res: NextResponse, refreshToken: string, maxAgeSec: number): void` ;
  - `clearSessionCookies(res: NextResponse): void` ;
  - `readRefreshToken(req: NextRequest): string | undefined`.
- Produces, dans `server/origin-check.ts` :
  - `isTrustedAuthRequest(req: Request): boolean` : vrai si `Origin` vaut exactement l'origine de `env.NEXT_PUBLIC_APP_URL` **et** si `Content-Type` commence par `application/json`.

- [ ] **Step 1 : tests qui échouent.**
  - **cookies :** après `setSessionCookies(res, "r1", 3600)`, le cookie refresh a `httpOnly`, `secure`, `sameSite: "strict"`, `path: "/api/auth"`, `maxAge: 3600` ; le cookie hint vaut `"1"` avec `httpOnly`, `sameSite: "lax"`, `path: "/"`, `maxAge: 3600`. Après `clearSessionCookies`, les deux ont `maxAge: 0`.
  - **auth-api :** `fetch` est simulé par `vi.stubGlobal`.
    - `loginUpstream` fait un POST vers `${API_URL}/auth/login` avec le corps JSON `{ email, password }` ;
    - une réponse 401 lève `UpstreamAuthError` avec `status === 401` ;
    - un `fetch` rejeté lève `UpstreamAuthError` avec `status === 503` ;
    - `{ accessToken: "a" }` sans les autres champs lève `InvalidApiResponseError` ;
    - `toClientSession({ …, expiresIn: 300 }, 1_000)` donne `expiresAt === 301_000` et ne contient pas de clé `refreshToken`.
  - **origin-check :**
    - `true` pour `Origin: http://localhost:3000` avec `Content-Type: application/json; charset=utf-8` ;
    - `false` pour `Origin: http://evil.test` ;
    - `false` sans `Origin` ;
    - `false` pour `Content-Type: text/plain`.
- [ ] **Step 2 :** Run : `bun run test src/server`. Expected : FAIL.
- [ ] **Step 3 :** implémenter. Chaque fichier de `src/server/` commence par `import "server-only"`.
- [ ] **Step 4 :** Run : `bun run test src/server src/lib/auth && bun lint`. Expected : PASS.
- [ ] **Step 5 :** commit. `git commit -m "feat: add server-side auth contract, cookies and origin check"` (après `git add -A`).

---

### Task 8 : `proxy.ts` (CSP nonce, next-intl, redirections)

**Files :**
- Create : `src/proxy.ts`, `src/proxy.test.ts`, `src/lib/csp.ts`, `src/lib/csp.test.ts`

**Interfaces :**
- Consumes : `routing` (Task 6), `AUTH_HINT_COOKIE` (Task 7), `env`.
- Produces :
  - `buildCsp(nonce: string, opts: { dev: boolean; apiOrigin: string; https: boolean }): string` dans `lib/csp.ts` (pur) ;
  - `proxy(req: NextRequest): NextResponse` (export par défaut) et `config.matcher`, qui exclut `api`, `_next`, `_vercel` et les fichiers avec extension. `api/auth` ne passe pas par le proxy.
  - Le nonce est transmis à Next par l'en-tête de **requête** `Content-Security-Policy` et par `x-nonce`, et par l'en-tête de réponse `Content-Security-Policy`.

- [ ] **Step 1 : tests qui échouent.**
  - **`csp.test.ts`, avec `buildCsp("abc", { dev: false, apiOrigin: "https://api.test", https: true })` :**
    - contient `script-src 'self' 'nonce-abc' 'strict-dynamic'` ;
    - contient `connect-src 'self' https://api.test` ;
    - contient `style-src 'self' 'unsafe-inline'`, `object-src 'none'`, `frame-ancestors 'none'` et `upgrade-insecure-requests` ;
    - ne contient pas `unsafe-eval`.

    Avec `dev: true`, la politique contient `'unsafe-eval'`. Avec `https: false`, elle ne contient pas `upgrade-insecure-requests` (décision du plan : sur `http://localhost`, cette directive casserait les appels au mock en E2E).
  - **`proxy.test.ts`, avec `new NextRequest("http://localhost:3000/…")` :**
    - `/` sans `auth_hint` → 307 vers `/login` ;
    - `/en` sans hint → redirection vers `/en/login` (la locale est conservée) ;
    - `/login` avec `auth_hint=1` → redirection vers `/` ;
    - `/login` sans hint → pas de redirection d'auth, et la réponse porte un `content-security-policy` avec `nonce-` ;
    - deux requêtes produisent deux nonces différents.
- [ ] **Step 2 :** Run : `bun run test src/proxy.test.ts src/lib/csp.test.ts`. Expected : FAIL.
- [ ] **Step 3 :** implémenter.
  - Nonce : `btoa(crypto.randomUUID())`.
  - Les routes publiques sont `/login` (préfixée ou non par la locale), en constante dans `proxy.ts`. Toute autre route de page est protégée.
  - La redirection d'auth se calcule **avant** le middleware next-intl. La réponse next-intl reçoit ensuite les en-têtes CSP.
- [ ] **Step 4 :** Run : `bun run test && bun run build && bun start`, puis `curl -sI http://localhost:3000/login | grep -i content-security`. Expected : la ligne CSP est présente, avec un nonce.
- [ ] **Step 5 :** commit. `git commit -m "feat: add proxy with nonce csp, i18n and auth redirects"` (après `git add -A`).

---

### Task 9 : Token en mémoire et `api-client` (sans rejeu)

**Files :**
- Create : `src/lib/auth/token-store.ts` (+ `.test.ts`), `src/lib/api-client.ts` (+ `.test.ts`)

**Interfaces :**
- Consumes : `ClientSession` (Task 7) ; `ApiError`, `InvalidApiResponseError` et `normalizeApiError` (Task 5).
- Produces :
  - `token-store` :
    - `getSession(): ClientSession | null` et `getAccessToken(): string | null` ;
    - `setSession(s: ClientSession): void` et `clearSession(): void` ;
    - `subscribe(listener: () => void): () => void`, compatible avec `useSyncExternalStore`.
  - `api.get<T>(path: string, schema: z.ZodType<T>): Promise<T>` ;
  - `api.post<T>(path, body: unknown, schema): Promise<T>`, ainsi que `api.patch` et `api.delete` avec la même forme. Une réponse 204 ou un corps vide est parsé comme `undefined`.
- Requête : `fetch(env.NEXT_PUBLIC_API_URL + path)` avec :
  - `credentials: "omit"` et `signal: AbortSignal.timeout(10_000)` ;
  - `Content-Type: application/json` quand il y a un corps ;
  - `Authorization: Bearer <token>` si un token est présent.

- [ ] **Step 1 : tests qui échouent** (`fetch` simulé par `vi.stubGlobal`).
  - **token-store :** `subscribe` est notifié par `setSession` et par `clearSession`. `getAccessToken()` vaut `null` après `clearSession`. Le module ne référence ni `localStorage` ni `sessionStorage` (garanti par la règle Oxlint).
  - **api-client :**
    - `api.get("/me", schema)` envoie `Authorization: Bearer t1` quand le store contient `t1`, et `credentials: "omit"` ;
    - une réponse 200 hors schéma lève `InvalidApiResponseError` ;
    - une réponse 422 `{ code: "invalid_request", fieldErrors: { displayName: ["too_long"] } }` lève une `ApiError` avec `status 422` et `fieldErrors.displayName` ;
    - une réponse 204 sur `api.delete` résout `undefined` ;
    - sans token, aucune en-tête `Authorization` n'est envoyée.
- [ ] **Step 2 :** Run : `bun run test src/lib/api-client.test.ts src/lib/auth/token-store.test.ts`. Expected : FAIL.
- [ ] **Step 3 :** implémenter. Le 401 se comporte pour l'instant comme une autre erreur ; le rejeu arrive à la Task 12.
- [ ] **Step 4 :** Run : la même commande. Expected : PASS.
- [ ] **Step 5 :** commit. `git commit -m "feat: add in-memory token store and api client"` (après `git add -A`).

---

### Task 10 : QueryClient, provider et API mock

**Files :**
- Create : `src/lib/query-client.ts` (+ `.test.ts`), `src/components/query-provider.tsx`, `e2e/mock-api.ts`
- Modify : `package.json` (script `mock:api` = `bun e2e/mock-api.ts`)

**Interfaces :**
- Produces :
  - `makeQueryClient(): QueryClient` : `staleTime: 30_000` ; `retry: (count, err) => !(err instanceof ApiError && err.status >= 400 && err.status < 500) && count < 3` ;
  - `QueryProvider({ children })` : un client par montage (`useState`) ; `ReactQueryDevtools` chargé par `next/dynamic` uniquement en développement ;
  - **API mock** sur le port `MOCK_API_PORT` (défaut `4010`), avec CORS `Access-Control-Allow-Origin: http://localhost:3000`, `Allow-Headers: Authorization, Content-Type`, `Allow-Methods: GET, POST, PATCH, OPTIONS`, sans credentials. Routes :
    - `POST /auth/login` : `demo@example.com` / `password` → session ; sinon 401 `{ code: "invalid_credentials" }` ;
    - `POST /auth/refresh` : rotation du refresh token, l'ancien devient invalide → 401 ;
    - `POST /auth/logout` → 204 ;
    - `GET /me` et `PATCH /me` `{ displayName }`, avec Bearer obligatoire, sinon 401.

    Tokens préfixés `access-` et `refresh-` (repérables en E2E). `expiresIn: 300`, `refreshExpiresIn: 86_400`. État en mémoire.

- [ ] **Step 1 : test qui échoue**, `query-client.test.ts` : `retry(0, new ApiError({ status: 404 }))` vaut `false` ; `retry(0, new ApiError({ status: 503 }))` vaut `true` ; `retry(3, new Error())` vaut `false` ; `getDefaultOptions().queries.staleTime === 30_000`.
- [ ] **Step 2 :** Run : `bun run test src/lib/query-client.test.ts`. Expected : FAIL. Implémenter, puis relancer. Expected : PASS.
- [ ] **Step 3 :** écrire le mock, puis vérifier à la main. Run : `bun run mock:api &`, puis :
  - `curl -s -XPOST localhost:4010/auth/login -H 'content-type: application/json' -d '{"email":"demo@example.com","password":"password"}'` → JSON avec `accessToken: "access-…"` ;
  - la même commande avec un mauvais mot de passe → 401 ;
  - `curl -s -XOPTIONS -i localhost:4010/me` → en-têtes CORS présents.

  Arrêter ensuite le mock lancé.
- [ ] **Step 4 :** commit. `git commit -m "feat: add query client, provider and mock api"` (après `git add -A`).

---

### Task 11 : Route Handlers d'auth

**Files :**
- Create : `src/app/api/auth/{login,refresh,logout}/route.ts` et un `route.test.ts` pour chaque route

**Interfaces :**
- Consumes : Task 7 en entier ; `logger` (Task 5).
- Produces : le contrat HTTP consommé par le client (Tasks 12, 14 et 15). Toutes les réponses portent `Cache-Control: no-store`. Toutes les erreurs ont la forme `{ code }`.

| Route | Cas | Réponse |
|---|---|---|
| toutes | `isTrustedAuthRequest` faux | 403 `forbidden_origin` |
| `login` | corps invalide (`credentialsSchema`) | 400 `invalid_request` |
| `login` | succès | 200 `ClientSession` + `setSessionCookies(refreshToken, refreshExpiresIn)` |
| `login` | upstream 400 ou 401 | 401 `invalid_credentials` |
| `login` | upstream 429 | 429 `too_many_requests` |
| `login` | upstream 5xx, réseau ou `InvalidApiResponseError` | 502 `upstream_unavailable` |
| `refresh` | pas de cookie | 401 `session_expired` + `clearSessionCookies` |
| `refresh` | succès | 200 `ClientSession` + cookies réécrits (rotation) |
| `refresh` | upstream 400 ou 401 | 401 `session_expired` + `clearSessionCookies` |
| `refresh` | upstream 5xx, réseau ou forme invalide | 503 `upstream_unavailable`, **cookies inchangés** |
| `logout` | toujours | 204 + `clearSessionCookies` ; `logoutUpstream` en best-effort (erreur journalisée, puis ignorée) |

- [ ] **Step 1 : tests qui échouent.** `vi.mock("@/server/auth-api")`. Chaque route est appelée avec `new NextRequest(url, { method: "POST", headers: { origin, "content-type": "application/json" }, body })`. Il y a un `it` par ligne du tableau. Ajouter aussi :
  - `login` : le corps de la réponse ne contient pas `refreshToken` (`expect(JSON.stringify(body)).not.toContain("refresh-")`) ;
  - le logger n'a jamais reçu le mot de passe (`vi.spyOn(console, "log")`, puis vérifier qu'aucun appel ne contient `"password"` en clair) ;
  - `refresh` 503 : l'en-tête `set-cookie` est absent.
- [ ] **Step 2 :** Run : `bun run test src/app/api`. Expected : FAIL.
- [ ] **Step 3 :** implémenter. Pas de logique métier dans les routes, seulement : vérification, parse, appel à `auth-api`, mapping vers le tableau.
- [ ] **Step 4 :** Run : `bun run test src/app/api && bun lint`. Expected : PASS.
- [ ] **Step 5 :** commit. `git commit -m "feat: add login, refresh and logout route handlers"` (après `git add -A`).

---

### Task 12 : Renouvellement (D24) et rejeu sur 401

**Files :**
- Create : `src/lib/auth/refresh.ts` (+ `.test.ts`)
- Modify : `src/lib/api-client.ts` (+ test)

**Interfaces :**
- Consumes : `token-store` (Task 9) ; le contrat de `/api/auth/refresh` (Task 11).
- Produces :
  - `refreshSession(): Promise<ClientSession | null>` :
    - une seule promesse en vol par onglet ;
    - exécutée dans `navigator.locks.request("auth-refresh", …)` si `navigator.locks` existe. Sinon, appel direct, avec le commentaire `// shortcut: no Web Locks, per-tab dedupe only; acceptable for very old browsers`.
    - fait un `POST /api/auth/refresh` avec `credentials: "same-origin"`, `Content-Type: application/json` et un corps `{}`.
    - Sur 200 : `setSession`, puis renvoie la session. Sur 401 : `clearSession`, puis renvoie `null`. Sur un autre statut ou une erreur réseau : lève `RefreshUnavailableError`.
  - `class RefreshUnavailableError extends Error`.
  - `msUntilRefresh(expiresAt: number, now: number): number` = `Math.max(0, expiresAt - 60_000 - now)`.
  - `api-client`, sur un 401 :
    1. `await refreshSession()` ;
    2. si le résultat est `null`, lever `ApiError(401)` (le store est déjà vidé) ;
    3. sinon, rejouer **une fois** avec le nouveau token. Un second 401 → `clearSession()`, puis `ApiError(401)`. Si le refresh lève une erreur, la propager.

- [ ] **Step 1 : tests qui échouent.**
  - **refresh :**
    - trois appels simultanés à `refreshSession()` font un seul `fetch` et résolvent la même session ;
    - quand `navigator.locks.request` est simulé, il est appelé avec `"auth-refresh"` ; quand `navigator.locks` est `undefined`, le refresh fonctionne quand même ;
    - une réponse 401 renvoie `null` et vide le store ;
    - une réponse 503 lève `RefreshUnavailableError` ;
    - après résolution, un nouvel appel refait un `fetch` (pas de cache permanent) ;
    - `msUntilRefresh(100_000, 0)` vaut `40_000` ; `msUntilRefresh(50_000, 0)` vaut `0` ; `msUntilRefresh(0, 10_000)` vaut `0` (Review Focus 2).
  - **api-client (Review Focus 4) :**
    - 401 puis refresh OK puis 200 → résout, avec exactement 2 appels à l'API et le second en `Bearer t2` ;
    - 401, refresh OK, puis encore 401 → `ApiError` 401, store vidé, pas de troisième appel ;
    - 401 puis refresh `null` → `ApiError` 401, un seul appel à l'API ;
    - 401 puis refresh qui lève une erreur → la promesse rejette avec `RefreshUnavailableError`.
- [ ] **Step 2 :** Run : `bun run test src/lib`. Expected : FAIL.
- [ ] **Step 3 :** implémenter.
- [ ] **Step 4 :** Run : `bun run test src/lib`. Expected : PASS.
- [ ] **Step 5 :** commit. `git commit -m "feat: add coordinated token refresh and single 401 replay"` (après `git add -A`).

---

### Task 13 : Fondation UI (shadcn, tokens, Storybook, projets Vitest browser, layout, pages d'erreur)

**Files :**
- Create : `components.json`, `src/components/ui/{button,input,label,form,card,sonner}.tsx` (générés), `.storybook/{main,preview}.ts`, `src/app/[locale]/{error,not-found,loading}.tsx`, `src/app/global-error.tsx`, `src/components/ui/button.stories.tsx`
- Modify : `src/app/globals.css` (`@import "tailwindcss"` + `@theme`), `src/app/[locale]/layout.tsx`, `vitest.config.ts`, `package.json`

**Interfaces :**
- Consumes : `QueryProvider` (Task 10), messages (Task 6).
- Produces :
  - layout `[locale]` qui monte `NextIntlClientProvider` > `QueryProvider` > `{children}` + `<Toaster nonce={nonce} />` (avec `nonce = (await headers()).get("x-nonce")`). `AuthProvider` s'y ajoute à la Task 14.
  - projets Vitest `browser` (provider `@vitest/browser-playwright`, Chromium headless, include `src/**/*.browser.test.{ts,tsx}`) et `storybook` (`@storybook/addon-vitest`) ;
  - scripts `test:browser`, `storybook` et `storybook:build` ;
  - addon-a11y avec `parameters.a11y.test = "error"` dans `preview.ts`.

- [ ] **Step 1 :** `bunx shadcn@4.24 init`, puis `bunx shadcn add button input label form card sonner`. Ce sont les seuls composants installés au départ (§16).
- [ ] **Step 2 :** `bunx storybook@11 init --type nextjs-vite`. Supprimer les stories d'exemple. Ajouter `addon-a11y`, `addon-docs` et `addon-vitest`. Écrire `button.stories.tsx` avec deux variantes.
- [ ] **Step 3 :** écrire `error.tsx` (bouton « réessayer », texte i18n via `errorMessageKey`), `not-found.tsx`, `loading.tsx` (squelette) et `global-error.tsx` (HTML minimal sans i18n, car le provider peut être cassé).
- [ ] **Step 4 :** vérifier. Run : `bunx playwright install chromium && bun run test:browser && bun run storybook:build`. Expected : la story du bouton passe en a11y ; le build Storybook réussit.
- [ ] **Step 5 :** vérifier l'absence de violation CSP. Run : `bun run build && bun start`, puis ouvrir `/login` (page vide pour l'instant, ou 404 localisé). Expected : aucune erreur `Content Security Policy` dans la console du navigateur.
- [ ] **Step 6 :** commit. `git commit -m "feat: add shadcn ui, storybook and browser test projects"` (après `git add -A`).

---

### Task 14 : État d'auth côté client (`AuthProvider`, `RequireAuth`, `callbackUrl`)

**Files :**
- Create : `src/lib/auth/callback-url.ts` (+ `.test.ts`), `src/lib/auth/auth-provider.tsx` (+ `.browser.test.tsx`), `src/lib/auth/require-auth.tsx` (+ `.browser.test.tsx`)
- Modify : `src/app/[locale]/layout.tsx` (monter `AuthProvider` sous `QueryProvider`)

**Interfaces :**
- Consumes : `refreshSession`, `msUntilRefresh` et `RefreshUnavailableError` (Task 12) ; `token-store` (Task 9) ; `normalizeApiError` (Task 5) ; `Credentials` et `clientSessionSchema` (Task 7) ; `useRouter` (Task 6).
- Produces :
  - `safeCallbackUrl(raw: string | null | undefined): string` : renvoie `raw` seulement s'il commence par `/` et pas par `//` ni par `/\`, après un `decodeURIComponent` ; sinon `"/"`.
  - `type AuthStatus = "loading" | "authenticated" | "anonymous"`.
  - `AuthProvider({ children })` et `useAuth(): { status: AuthStatus; user: AuthUser | null; login(input: Credentials): Promise<void>; logout(): Promise<void> }`.
    - `login` lève une `ApiError` (`normalizeApiError`) en cas d'échec.
    - Au montage : `refreshSession()`. Une session → `authenticated`. `null` → `anonymous`. `RefreshUnavailableError` → `POST /api/auth/logout`, puis `anonymous` (Review Focus 1).
    - Pendant `authenticated` : un `setTimeout(refreshSession, msUntilRefresh(expiresAt, Date.now()))`, reprogrammé à chaque nouvelle session.
    - Quand la session passe à `null` : `queryClient.clear()`.
    - `logout` : `POST /api/auth/logout`, puis `clearSession()`, puis `BroadcastChannel("auth").postMessage("logout")`. À la réception de ce message, l'onglet fait `clearSession()`.
  - `RequireAuth({ children })` : squelette pendant `loading` ; si `anonymous`, `router.replace("/login?callbackUrl=" + encodeURIComponent(pathname))`.

- [ ] **Step 1 : tests qui échouent.**
  - **`callback-url.test.ts` (Review Focus 3), avec `it.each` :**
    - `"/settings?tab=1"` donne `"/settings?tab=1"` ;
    - `"//evil.com"`, `"/\\evil.com"`, `"https://evil.com"`, `"%2F%2Fevil.com"`, `"javascript:alert(1)"`, `""`, `null` et `undefined` donnent tous `"/"`.
  - **`auth-provider.browser.test.tsx`** (`refreshSession` simulé par `vi.mock`, `fetch` simulé par `vi.stubGlobal`) :
    - la session est résolue → `status` passe de `loading` à `authenticated` et `user.displayName` est affiché ;
    - `null` → `anonymous` ;
    - `RefreshUnavailableError` → `fetch` a été appelé avec `/api/auth/logout`, puis `anonymous` ;
    - `logout()` → `clearSession` est appelé, `postMessage("logout")` est émis, et le cache Query est vide (une query semée avant est absente) ;
    - un message `"logout"` reçu sur le canal → `anonymous` ;
    - `login` avec une réponse 401 `{ code: "invalid_credentials" }` → rejette avec une `ApiError` dont le code est `invalid_credentials`.
  - **`require-auth.browser.test.tsx`** : `loading` affiche un squelette (`role="status"`) ; `anonymous` appelle `router.replace` avec `/login?callbackUrl=%2Fsettings` ; `authenticated` rend les enfants.
- [ ] **Step 2 :** Run : `bun run test src/lib/auth/callback-url.test.ts && bun run test:browser src/lib/auth`. Expected : FAIL.
- [ ] **Step 3 :** implémenter. `status` et `user` se lisent par `useSyncExternalStore(subscribe, getSession)`, avec un état local `ready` pour distinguer `loading`.
- [ ] **Step 4 :** Run : la même commande. Expected : PASS.
- [ ] **Step 5 :** commit. `git commit -m "feat: add auth provider, require-auth guard and safe callback url"` (après `git add -A`).

---

### Task 15 : Feature `auth` (login, logout)

**Files :**
- Create : `src/features/auth/schemas.ts`, `src/features/auth/hooks/use-login.ts` (+ `.browser.test.ts`), `src/features/auth/components/login-form.tsx` (+ `.stories.tsx`, `.browser.test.tsx`), `src/features/auth/components/logout-button.tsx`, `src/app/[locale]/(public)/login/page.tsx`
- Modify : `messages/{fr,en}.json` (namespace `auth`)

**Interfaces :**
- Consumes : `useAuth` et `safeCallbackUrl` (Task 14) ; `credentialsSchema` (Task 7) ; `errorMessageKey` (Task 5) ; `Form` de shadcn (Task 13).
- Produces :
  - `loginInputSchema = credentialsSchema`, avec des messages d'erreur qui sont des clés i18n (`auth.login.emailInvalid`, `auth.login.passwordRequired`) → `LoginInput` ;
  - `useLogin(): { form: UseFormReturn<LoginInput>; onSubmit: (e?: BaseSyntheticEvent) => Promise<void>; isPending: boolean; errorKey: string | null }`. En cas de succès : `router.replace(safeCallbackUrl(searchParams.get("callbackUrl")))`. En cas d'`ApiError` : `errorKey = errorMessageKey(err)`.
  - `LoginForm()` : affichage seulement, et `LogoutButton()` : appelle `useAuth().logout`.
  - Clés i18n `auth.login.{title, email, password, submit, emailInvalid, passwordRequired}` et `auth.logout`, en `fr` et en `en`.

- [ ] **Step 1 : tests qui échouent.**
  - **`use-login.browser.test.ts`** (`useAuth` simulé) :
    - avec un email invalide, `login` n'est pas appelé et `form.formState.errors.email` est défini ;
    - un succès avec `?callbackUrl=%2Fsettings` → `replace("/settings")` ;
    - un succès avec `?callbackUrl=%2F%2Fevil.com` → `replace("/")` ;
    - un rejet `new ApiError({ status: 401, code: "invalid_credentials" })` → `errorKey === "errors.invalid_credentials"`.
  - **`login-form.browser.test.tsx`** :
    - les champs sont accessibles par leur label (`getByLabelText`) ;
    - le bouton est désactivé pendant `isPending` ;
    - une erreur s'affiche dans un `role="alert"`.
- [ ] **Step 2 :** Run : `bun run test:browser src/features/auth`. Expected : FAIL.
- [ ] **Step 3 :** implémenter. La story de `LoginForm` mocke le hook via un argument ou un décorateur : pas de réseau.
- [ ] **Step 4 :** vérifier. Run : `bun run test:browser src/features/auth && bun run i18n:check`. Expected : PASS. Puis, à la main, `bun run mock:api` + `bun dev` : `/login` → connexion avec demo → redirection vers `/` (page encore vide).
- [ ] **Step 5 :** commit. `git commit -m "feat(auth): add login form and logout button"` (après `git add -A`).

---

### Task 16 : Feature `profile` (exemple lecture et écriture)

**Files :**
- Create :
  - `src/features/profile/schemas.ts` ;
  - `models/profile.ts` (+ `.test.ts`) ;
  - `api/queries.ts` et `api/mutations.ts` (+ `.test.ts`) ;
  - `hooks/use-profile.ts` et `hooks/use-update-name.ts` (+ `.browser.test.ts`) ;
  - `components/profile-card.tsx` et `components/update-name-form.tsx` (+ `.stories.tsx`, `.browser.test.tsx`) ;
  - `src/app/[locale]/(app)/layout.tsx` et `src/app/[locale]/(app)/page.tsx`.
- Delete : le placeholder `src/app/[locale]/page.tsx`.
- Modify : `messages/{fr,en}.json` (namespace `profile`).

**Interfaces :**
- Consumes : `api` (Tasks 9 et 12) ; `RequireAuth` (Task 14) ; `LogoutButton` (Task 15) ; `errorMessageKey` (Task 5).
- Produces :
  - `profileDtoSchema = authUserSchema` (même forme que `GET /me`) → `ProfileDto` ; `updateNameInputSchema = z.object({ displayName: z.string().trim().min(1).max(80) })` (bornes : décision du plan) → `UpdateNameInput` ;
  - `type Profile = { id: string; displayName: string; email: string }` ; `toProfile(dto: ProfileDto): Profile` ; `formatDisplayName(p: Profile): string` (renvoie `displayName`, ou la partie de l'email avant `@` si `displayName` est vide après `trim`) ;
  - `getMe(): Promise<Profile>` et `profileQueries = { all: () => ["profile"] as const, me: () => queryOptions({ queryKey: ["profile", "me"], queryFn: getMe }) }` ;
  - `updateName(input: UpdateNameInput): Promise<Profile>` (`PATCH /me`) ;
  - `useProfile()` = `useQuery(profileQueries.me())` ;
  - `useUpdateName(): { form; onSubmit; isPending }`. En cas de succès : `invalidateQueries({ queryKey: profileQueries.all() })` + toast `profile.form.saved`. Pour une `ApiError` avec `fieldErrors.displayName` : `form.setError("displayName", …)`. Pour une autre erreur : `toast.error(t(errorMessageKey(err)))`.
  - `(app)/layout.tsx` = `<RequireAuth>` + en-tête avec `LogoutButton`. `(app)/page.tsx` monte `ProfileCard` et `UpdateNameForm`.

- [ ] **Step 1 : tests qui échouent.**
  - **`models/profile.test.ts` :** `formatDisplayName({ id: "1", displayName: "  ", email: "ana@x.io" })` vaut `"ana"` ; avec `displayName: "Ana"`, il vaut `"Ana"`.
  - **`api/queries.test.ts` :** `profileQueries.me().queryKey` vaut `["profile", "me"]` et commence par `profileQueries.all()`. `getMe()` appelle `api.get("/me", profileDtoSchema)` (`api` simulé par `vi.mock`) et renvoie un `Profile`.
  - **`api/mutations.test.ts` :** `updateName({ displayName: "Ana" })` appelle `api.patch("/me", { displayName: "Ana" }, profileDtoSchema)`.
  - **`use-update-name.browser.test.ts`** (wrapper `QueryClient`, `updateName` simulé) :
    - en cas de succès, `invalidateQueries` est appelé avec `{ queryKey: ["profile"] }` ;
    - un rejet `new ApiError({ status: 422, fieldErrors: { displayName: ["too_long"] } })` remplit `form.formState.errors.displayName` ;
    - une chaîne vide est bloquée par le schéma, sans appel réseau.
  - **`update-name-form.browser.test.tsx` :** le champ est labellisé ; la soumission appelle `onSubmit`.
- [ ] **Step 2 :** Run : `bun run test src/features/profile && bun run test:browser src/features/profile`. Expected : FAIL.
- [ ] **Step 3 :** implémenter.
- [ ] **Step 4 :** vérifier. Run : les mêmes commandes, puis `bun run i18n:check && bun lint`. Expected : PASS. À la main avec le mock :
  - connexion → profil affiché ;
  - modification du nom → toast, puis nom mis à jour ;
  - rechargement → toujours connecté ;
  - logout dans un onglet → le 2e onglet bascule sur `/login`.
- [ ] **Step 5 :** commit. `git commit -m "feat(profile): add example profile read/update feature"` (après `git add -A`).

---

### Task 17 : Couverture et E2E

**Files :**
- Create : `playwright.config.ts`, `e2e/auth.spec.ts`
- Modify : `vitest.config.ts` (couverture), `package.json` (`test:coverage`, `test:e2e`, et `check` complet sauf `check:agents`)

**Interfaces :**
- Produces :
  - couverture v8 avec `include: ["src/**"]` et `exclude: ["src/components/ui/**", "**/*.stories.tsx", "src/app/**/{layout,page}.tsx"]`, seuils `lines/functions/branches: 80`, sur les projets `unit` + `browser` ;
  - `webServer` Playwright : `bun run mock:api` (port 4010) et `bun run build && bun start` (port 3000, avec `.env.e2e`), avec `reuseExistingServer: !process.env.CI`.

- [ ] **Step 1 : écrire `e2e/auth.spec.ts`.**
  - **`test("login, protected page, reload, logout")` :**
    1. `/` redirige vers `/login` ;
    2. remplir avec demo, puis voir le nom du profil ;
    3. `page.reload()` : le nom est toujours visible, sans passer par `/login` ;
    4. cliquer sur logout : retour sur `/login`.
  - **`test("csp header with nonce and no violations")` :** la réponse du document a un `content-security-policy` qui correspond à `/'nonce-[^']+'/`. `page.on("console")` ne collecte aucun message contenant `Content Security Policy` pendant le parcours de login.
  - **`test("no token reachable from javascript")` :** après la connexion, `page.evaluate` sur `JSON.stringify({ ...localStorage, ...sessionStorage }) + document.cookie` ne contient ni `access-` ni `refresh-`.
  - **`test("logout propagates to another tab")` :** deux pages dans le même contexte, connectées ; logout dans la première → la deuxième arrive sur `/login`.
- [ ] **Step 2 :** Run : `bun run test:e2e`. Expected : les 4 tests PASS. Corriger le code (pas les tests) si un test échoue.
- [ ] **Step 3 :** Run : `bun run test:coverage`. Expected : seuils de 80 % atteints. S'ils ne le sont pas, ajouter les tests manquants dans les modules concernés. Ne pas baisser le seuil.
- [ ] **Step 4 :** script `check` = `format:check → lint → typecheck → i18n:check → test:coverage`. Run : `bun check`. Expected : vert.
- [ ] **Step 5 :** commit. `git commit -m "test: add coverage thresholds and auth e2e journey"` (après `git add -A`).

---

### Task 18 : Docs agents et vérification

**Files :**
- Create :
  - `scripts/map-shared.ts` (+ `.test.ts`) et `scripts/check-agent-docs.ts` (+ `.test.ts`) ;
  - `docs/agents/shared-index.md` (généré) et `docs/agents/recipes/*.md` (10 recettes) ;
  - `docs/architecture.md` et `docs/decisions/*.md` ;
  - `AGENTS.md`, `CLAUDE.md`, `.gemini/settings.json` et `.claude/settings.json` ;
  - `README.md` (remplace celui de create-next-app) et `CHANGELOG.md`.
- Modify : `package.json` (`map`, `check:agents`, et `check` final)

**Interfaces :**
- Produces :
  - `buildSharedIndex(root: string): string` : liste en markdown, triée par fichier, des exports de `src/lib`, `src/models`, `src/hooks` et `src/components` (hors `ui/`). Un export est détecté par la regex `export (async )?(function|const|class|type|interface) (\w+)`, avec le commentaire `// shortcut: regex, not a TS parser; switch to the TS API if exports get missed`.
  - `findBrokenRefs(docs: { path: string; content: string }[], exists: (p: string) => boolean, scripts: string[]): string[]`. Un contenu entre backticks est traité comme un chemin s'il correspond à `/^[@\w.\-\/\[\]()]+\.(ts|tsx|md|json|pkl|yml|css)$/` ou s'il finit par `/`. `@/` est résolu en `src/`. Les contenus avec `*` ou `<` sont ignorés. `bun run x` et `bun x` (hors commandes natives de bun) doivent exister dans `scripts`. Le résultat liste les problèmes.
  - `check:agents` : `findBrokenRefs` sur `AGENTS.md` et `docs/agents/recipes/*.md`, plus une comparaison entre `buildSharedIndex` et le fichier commité. Sortie 1 en cas d'écart.

- [ ] **Step 1 : tests qui échouent.**
  - `buildSharedIndex` sur une fixture `scripts/fixtures/shared/src/lib/a.ts` (`export function foo` et `export const bar`) : le résultat contient `foo` et `bar` sous `src/lib/a.ts`. Les fichiers de `components/ui` sont absents.
  - `findBrokenRefs` :
    - `` `src/lib/missing.ts` `` est signalé ;
    - `` `src/features/<f>/api/` `` est ignoré ;
    - `` `@/lib/api-client.ts` `` est résolu en `src/lib/api-client.ts` ;
    - `bun run nope` est signalé ;
    - `bun run test` est accepté.
- [ ] **Step 2 :** Run : `bun run test scripts`. Expected : FAIL. Implémenter, puis relancer. Expected : PASS.
- [ ] **Step 3 :** écrire `AGENTS.md` (150 lignes au maximum) selon le plan du §11.2, dans cet ordre exact. `CLAUDE.md` contient la seule ligne `@AGENTS.md`. `.gemini/settings.json` déclare `AGENTS.md` comme fichier de contexte : vérifier la clé exacte dans la doc de Gemini CLI (probablement `context.fileName`). Dans `.claude/settings.json` :
  - `permissions.ask` : `Bash(bun add:*)` et `Bash(bun remove:*)` ;
  - `permissions.deny` : `Read(.env*)` ;
  - `permissions.allow` : `Read(.env.example)`.
- [ ] **Step 4 :** écrire les 10 recettes du §11.3. Chacune suit le format Quand / Fichiers / Étapes / Test à écrire / Commande de vérification / Pièges, en 60 lignes au maximum.
- [ ] **Step 5 :** ADR courts (contexte, décision, conséquences), groupés par sujet (décision du plan, pour éviter 25 fichiers) :
  - `0001-deux-starters` (D1–D3) ;
  - `0002-auth-sans-trpc` (D4, D21) ;
  - `0003-token-en-memoire-et-csp` (D22, D5) ;
  - `0004-cookie-refresh-opaque` (D23) ;
  - `0005-renouvellement-web-locks` (D15, D24) ;
  - `0006-query-keys` (D20, D25) ;
  - `0007-couches-et-remontee` (D17–D19) ;
  - `0008-outillage-qualite` (D6, D11) ;
  - `0009-choix-techniques` (D7, D8, D9, D12, D13, D14) ;
  - `0010-e2e-et-hebergement` (D10, D16) ;
  - `0011-variante-cookie-api` ;
  - `0012-style-src-unsafe-inline`.

  Écrire aussi `architecture.md` (§4 abrégé, avec un renvoi vers la spec).
- [ ] **Step 6 :** README :
  - quickstart (`bun install`, `cp .env.example .env.local`, `bun run mock:api`, `bun dev`) ;
  - prérequis de l'API externe (CORS, durée du token, fenêtre de grâce, §8.3) ;
  - « adapter ou supprimer `profile` au jour 1 » ;
  - test manuel des frontières (ajouter un import inter-feature, puis constater l'erreur de `bun lint`) ;
  - renvoi vers `AGENTS.md`.
- [ ] **Step 7 :** Run : `bun run map && bun run check:agents && bun check`. Expected : vert. Ajouter `check:agents` dans `check`, entre `i18n:check` et `test:coverage`.
- [ ] **Step 8 :** commit. `git commit -m "docs: add agents guide, recipes, adrs and doc integrity check"` (après `git add -A`).

---

### Task 19 : Docker et CI finale

**Files :**
- Create : `Dockerfile`, `.dockerignore`, `.github/dependabot.yml`, `.github/pull_request_template.md`
- Modify : `.github/workflows/ci.yml`

**Interfaces :**
- Produces : une image qui écoute sur le port 3000, `CMD ["node", "server.js"]`, avec l'utilisateur `node` (non-root).

- [ ] **Step 1 : `Dockerfile` multi-stage.**
  - Base `node:26-slim`, avec `COPY --from=oven/bun:1.4.4 /usr/local/bin/bun /usr/local/bin/bun`.
  - Stage `deps` : `bun install --frozen-lockfile`.
  - Stage `build` :
    - `ARG NEXT_PUBLIC_APP_URL` et `ARG NEXT_PUBLIC_API_URL` (valeurs inlinées au build : une image par environnement, à noter dans l'ADR 0010) ;
    - `ENV SKIP_ENV_VALIDATION=1` ;
    - `bun run build`.
  - Stage `runner` : copier `.next/standalone`, `.next/static` et `public`, avec `USER node` et `ENV NODE_ENV=production`.

  `.dockerignore` : `node_modules`, `.next`, `.git`, `.env*` (sauf `.env.example`), `coverage`, `playwright-report`, `storybook-static`.
- [ ] **Step 2 :** vérifier. Run : `docker build -t next-starter --build-arg NEXT_PUBLIC_APP_URL=http://localhost:3000 --build-arg NEXT_PUBLIC_API_URL=http://localhost:4010 . && docker run --rm -p 3000:3000 -e API_URL=http://host.docker.internal:4010 next-starter`, puis `curl -sI localhost:3000/login`. Expected : 200, avec l'en-tête CSP. Arrêter le conteneur lancé.
- [ ] **Step 3 :** `ci.yml`, conforme au §12.2 :
  1. setup ;
  2. `bun install --frozen-lockfile` ;
  3. `bun audit` ;
  4. `bunx playwright install --with-deps chromium` ;
  5. `bun check` ;
  6. `bun run build` ;
  7. `bun run test:e2e` ;
  8. `docker build` sans push.

  Toutes les actions sont épinglées par SHA. `dependabot.yml` couvre npm et github-actions, avec `cooldown: default-days: 7`. Le template de PR reprend la checklist de la DoD feature (§14).
- [ ] **Step 4 :** commit. `git commit -m "ci: add docker image build, e2e and dependency updates"` (après `git add -A`).

---

### Task 20 : Recette finale (DoD du starter, §14)

- [ ] **Step 1 :** `git clone` du repo dans un dossier temporaire, puis `bun install && cp .env.example .env.local && bun run mock:api & bun dev`. Expected : login, page protégée, rechargement sans nouvelle connexion, logout, y compris dans un 2e onglet. Le tout en moins de 5 minutes depuis le clone.
- [ ] **Step 2 :** dans le clone, `bun check && bun run build && bun run test:e2e && docker build .`. Expected : tout est vert.
- [ ] **Step 3 :** test manuel des frontières, tel que décrit dans le README. Expected : `bun lint` échoue sur l'import inter-feature.
- [ ] **Step 4 :** essai d'agent. Demander à Claude Code, puis à un deuxième agent (Codex ou Gemini CLI), de créer une feature `notes` (lecture seule, `GET /notes`) en suivant `docs/agents/recipes/new-feature.md`. Expected : `bun check` est vert, sans contournement de règle. Supprimer la feature ensuite.
- [ ] **Step 5 :** tag `v0.1.0` + entrée `CHANGELOG.md`. Commit : `git commit -m "chore: release v0.1.0"` (après `git add -A`). Ouvrir une PR seulement si un remote existe.
