# Next Starter — Standalone : design

- **Date :** 2026-12-20 (révision 2 : abandon de tRPC, token en mémoire)
- **Statut :** validé (2026-12-20)
- **Périmètre :** starter **standalone**, une app simple qui consomme une API externe. Le starter **monorepo** (apps fullstack, tRPC, Drizzle, Better Auth) fera l'objet d'un design séparé.
- **Références analysées :** `PROJECT/life-app` (Turborepo T3, mobile Expo), `PAYNAH/paynah-b2c` (Next standalone, gateway externe).

---

## 1. Intention

Fournir un socle Next.js prêt pour la production qui évite de reprendre les mêmes décisions à chaque projet : architecture par feature, outillage qualité, tests, i18n, authentification déléguée sûre, et documentation exploitable par n'importe quel agent IA.

**Pourquoi :** les deux projets de référence montrent les mêmes dérives quand ces décisions ne sont pas prises au départ :
- deux mécanismes pour la même chose (formulaires, tests, loggers, dates, clients HTTP) ;
- des frontières écrites mais non appliquées ;
- une documentation agents qui pourrit (liens vers `.cursor/` supprimé, symlinks cassés, contenu triplé chez paynah) ;
- un JWT exposé de façon persistante au navigateur (paynah).

### Objectifs
1. Cloner → `bun install` → `bun dev` fonctionne en moins de 5 minutes, avec une API mock.
2. Un seul mécanisme par sujet.
3. Les règles d'architecture sont **vérifiées par outil** (lint, CI), pas seulement écrites.
4. Un agent peut créer une feature en lisant `AGENTS.md` + une recette, sans parcourir tout le repo.
5. Le serveur Next ne relaie pas le trafic métier : il ne fait que l'authentification et le rendu (D21).
6. Le refresh token n'est jamais accessible au JavaScript. L'access token ne vit qu'en mémoire, avec une durée de vie courte et une CSP stricte (D22).

### Non-objectifs
- Base de données, ORM, migrations, tRPC (→ starter monorepo).
- Gestion des utilisateurs, mots de passe, MFA (→ service d'auth externe).
- Mobile, NativeWind (→ monorepo).
- Monitoring (Sentry), analytics, feature flags, dark mode : point d'extension documenté, non installé.
- Rendu serveur des données protégées : le serveur n'a pas l'access token (§4.3).

### Anti-objectifs (échec même si « ça marche »)
- Une feature d'exemple qui devient du code mort (cf. le template `posts` de life-app).
- Des instructions agents dupliquées par outil.
- Un `index.ts` de réexport par dossier.
- Une règle documentée que rien ne vérifie.
- Un token stocké dans `localStorage`, `sessionStorage` ou un cookie lisible par JS.

---

## 2. Decision Log

| # | Décision | Statut |
|---|---|---|
| D1 | Deux starters : standalone (apps simples) + monorepo Turborepo (apps fullstack) | ✅ validé |
| D2 | Le standalone est conçu et construit en premier | ✅ validé |
| D3 | Le standalone n'a pas de backend propre ; il consomme une API externe | ✅ validé |
| D4 | ~~tRPC est le BFF unique~~ → remplacé par D21 | ❌ révoqué |
| D5 | ~~Session JWE `jose`~~ → remplacé par D22/D23 | ❌ révoqué |
| D6 | Pas de `lint-staged` ; `hk` gère les fichiers staged | ✅ validé |
| D7 | TypeScript 5.9 (pas 7.x) | ✅ validé |
| D8 | Formulaires : react-hook-form + zodResolver | ✅ validé |
| D9 | NativeWind exclu du standalone | ✅ validé |
| D10 | Un seul parcours E2E Playwright contre une API mock | ✅ validé |
| D11 | Formatage : oxfmt (repli : Prettier) | ✅ validé |
| D12 | Client HTTP : `fetch` natif, pas d'axios | ✅ validé |
| D13 | Logger : module maison < 40 lignes (JSON + masquage), pas de pino | ✅ validé |
| D14 | Next tourne sous Node (LTS 26) ; Bun = package manager + script runner | ✅ validé |
| D15 | Refresh coordonné par le navigateur, sans verrou serveur ni Redis. Mise en œuvre révisée par D24 | ✅ validé |
| D16 | Hébergement neutre : `Dockerfile` multi-stage (non-root, `output: standalone`) construit en CI sans push ; Vercel fonctionne sans config | ✅ validé |
| D17 | Pas de dossier `shared/` : couches communes à plat dans `src/` (`components/ui`, `lib`, `hooks`, `server`, `models`) | ✅ validé |
| D18 | `features/<f>/models/` = métier pur (types, règles, calculs, mappers), consommé par hooks et `api/` ; pureté vérifiée par Oxlint | ✅ validé |
| D19 | Remontée du code quand une **2e** feature en a besoin (signal = erreur Oxlint). Destinations : `lib/`, `src/models/<domaine>/`, `components/`, `hooks/`. Inventaire `shared-index.md` généré (`bun run map`) et vérifié en CI | ✅ validé |
| D20 | ~~Query keys générées par tRPC~~ → remplacé par D25 | ❌ révoqué |
| D21 | Standalone **sans tRPC** : auth via 3 Route Handlers (`/api/auth/login`, `/refresh`, `/logout`) validés par Zod ; requêtes métier du navigateur **directement** vers l'API externe | ✅ validé |
| D22 | Access token **en mémoire** (jamais persisté) + **CSP stricte avec nonce**. Variante « cookie lu par l'API » documentée en ADR, non codée | ✅ validé |
| D23 | Refresh token dans un cookie `httpOnly; Secure; SameSite=Strict; Path=/api/auth`, opaque, sans `jose`. Un cookie indicateur non sensible (`Path=/`) sert aux redirections du proxy | ✅ validé |
| D24 | Renouvellement : promesse unique par onglet + **Web Locks API** entre onglets ; renouvellement proactif avant expiration + rejeu unique sur 401 | ✅ validé |
| D25 | Query keys : fabriques `queryOptions` par feature dans `features/<f>/api/queries.ts`, clés `['<feature>', '<ressource>', params?]`, invalidation par préfixe `['<feature>']` | ✅ validé |

---

## 3. Approches considérées

### 3.1 Forme du dépôt
- **A. Standalone** : retenu pour les apps simples (D1). Une config par outil, aucun build inter-package, contexte lisible en une passe par un agent.
- **B. Turborepo** : retenu pour les apps fullstack, dans un starter séparé. Il ne se justifie qu'avec plusieurs apps qui partagent API, schémas et tokens. life-app montre son coût sans ce besoin : 5 packages et 5 tooling pour une app web restée template.

### 3.2 Pont navigateur ↔ API externe
- **Appels directs du navigateur, token en mémoire (retenu, D21 + D22).**
  - Next ne voit que l'authentification : pas de couche de relais à faire monter en charge, pas de saut réseau en plus.
  - L'IETF décrit ce schéma (« OAuth 2.0 for Browser-Based Apps ») sous le nom de *Token-Mediating Backend*.
  - Prix : un XSS peut utiliser l'access token tant que la page est ouverte. D'où la CSP stricte, la durée de vie courte et un refresh token inaccessible au JS.
- **BFF tRPC (rejeté après réflexion, ex-D4).**
  - Le plus sûr : aucun token côté navigateur.
  - Mais la procédure n'est souvent qu'un passe-plat, le contrat est écrit deux fois, et c'est une couche de plus à faire monter en charge. tRPC est conservé pour le monorepo, où il parle à un backend possédé.
- **Cookie httpOnly lu directement par l'API (variante documentée, non codée).**
  - Encore plus sûr et sans relais.
  - Exige que le backend accepte l'auth par cookie, se protège contre le CSRF et partage le domaine parent de l'app. ADR `000X-variante-cookie-api.md`.
- **Server Actions + Route Handlers (rejeté).** Pas d'intérêt si Next ne relaie pas le trafic métier.

### 3.3 Session
- **Route Handlers + cookie opaque (retenu, D21/D23).** Aucune librairie d'auth : trois routes, un cookie.
- **Auth.js v5 Credentials (rejeté).** Encore en beta (`5.0.0-beta.32`), passé sous la gouvernance de l'équipe Better Auth. Il impose sa propre session serveur, inutile ici, et le refresh reste manuel.
- **Better Auth (rejeté ici).** Conçu pour posséder les utilisateurs.

---

## 4. Architecture Overview

### 4.1 Couches

| Couche | Emplacement | Responsabilité | Peut importer |
|---|---|---|---|
| Routes | `src/app/**` | Composition de pages, layouts, `error.tsx` / `not-found.tsx` / `loading.tsx`, Route Handlers d'auth | features, couches communes |
| Feature UI | `features/<f>/components/` | Rendu, aucune logique métier | `hooks/`, `models/` (types uniquement, `import type`), `schemas.ts` de sa feature ; `@/components`, `@/lib`, `@/hooks` |
| Feature hooks | `features/<f>/hooks/` | Adaptateurs : relient Query et formulaires à `models/` (état d'écran, données dérivées, invalidation). Ne calculent rien eux-mêmes | `api/`, `models/`, `schemas.ts` de sa feature ; `@/lib`, `@/hooks` |
| Feature api | `features/<f>/api/` | Fonctions d'appel aux endpoints de l'API externe + fabriques `queryOptions` (D25). Parse Zod des réponses, conversion DTO → modèle via `models/` | `models/`, `schemas.ts` de sa feature ; `@/lib/api-client` |
| Feature models | `features/<f>/models/` | **Métier pur** : types de domaine, constantes, règles et calculs, mappers DTO → domaine. Aucun React, aucune I/O | `schemas.ts` (types), `@/models`, `@/lib` (purs), `date-fns`, `zod` |
| Feature schémas | `features/<f>/schemas.ts` | Zod : formes des données de l'API externe et des formulaires, types inférés | `zod`, `@/lib` (purs) |
| Models partagés | `src/models/<domaine>/` | Métier pur partagé par ≥ 2 features (D19) | `@/lib` (purs), `date-fns`, `zod` |
| Couches communes | `src/{components,lib,hooks,server}/` | UI générique (`components/ui` = shadcn), utilitaires purs + `api-client` + `auth` client, hooks génériques, code server-only (auth-api, cookies) | `@/models` ; jamais `features/` |

**Règles dures (vérifiées par Oxlint, en erreur) :**
1. Une feature n'importe jamais une autre feature.
2. Les couches communes (`components/`, `lib/`, `hooks/`, `server/`, `models/`) n'importent jamais `features/`. Seul `src/models/` porte du métier partagé ; les autres n'en contiennent **aucun**. Cela évite la dérive de paynah, où `hooks/` à la racine contient des hooks métier.
3. `models/` (de feature ou `src/models/`) reste pur. Imports interdits : `react`, `next/*`, `@/lib/api-client`, `@/lib/auth`, `@/server/*`, `../hooks`, `../components`, `../api`.
4. `src/server/**` n'est importé que par `src/app/api/**` et `src/proxy.ts` (et contient `import "server-only"`).
5. `process.env` est interdit hors de `src/env.ts` et des fichiers de config.
6. Imports interdits : `dayjs`, `moment`, `luxon`, `axios`, `zod/v4`. `console.*` est interdit, sauf dans `lib/logger.ts`.
7. `localStorage` et `sessionStorage` sont interdits dans `lib/auth/**` (le token ne doit jamais être persisté).

**Communication entre features :** par la composition dans `app/` (une page monte deux features), par l'invalidation de cache par préfixe de clé (D25, sans import), ou en remontant le code commun (D19). Une feature ne peut pas exposer de « public API » à une autre.

**Remontée du code (D19) :**
1. Le code naît dans sa feature. « Ça pourrait resservir » n'est pas un critère.
2. Signal : une 2e feature en a besoin → l'import inter-feature est une erreur Oxlint → l'agent suit `promote-shared-code.md`, jamais un contournement.
3. Destination : utilitaire pur non métier → `lib/` ; métier → `src/models/<domaine>/` ; UI générique → `components/` ; hook générique → `hooks/`.
4. Avant d'écrire une fonction, l'agent consulte `docs/agents/shared-index.md`. Ce fichier est généré par `bun run map` (exports de `lib/`, `models/`, `hooks/`, `components/`) et vérifié à jour par `check:agents` en CI.

### 4.2 Dépendances entre couches

```
app/ ──► features/<f>/components ──► features/<f>/hooks ──► features/<f>/api ──► lib/api-client ──► API externe
  │              │                          │                    │                    │
  │              └──► components/ui         └──► models/  ◄──────┘                    └──► lib/auth (token mémoire)
  │                                                                                          │
  └──► app/api/auth/*/route.ts ──► server/auth-api ──► API externe          (refresh) ──────┘
                  │
                  └──► server/cookies (refresh token httpOnly)
```

### 4.3 Flux de données

**Chargement d'une page protégée :**
```
Requête document ─► proxy.ts : nonce + en-tête CSP, i18n, cookie indicateur absent → redirection /login
                ─► RSC : rendu de la coquille (aucune donnée protégée côté serveur)
                ─► client : <AuthProvider> au montage → POST /api/auth/refresh (cookie Path=/api/auth envoyé)
                ─► route : lit le refresh token → POST {API}/auth/refresh → réécrit le cookie (rotation)
                         → répond { accessToken, expiresAt, user }
                ─► AuthProvider stocke le token EN MÉMOIRE, puis débloque les queries (statut "authenticated")
                ─► useQuery(profileQueries.me()) ─► api-client (Bearer) ─► API externe (CORS)
```

**Écriture :**
```
Form (RHF + zodResolver) ─► hook useXxx : useMutation({ mutationFn: updateName })
  ─► api-client : Authorization: Bearer <token mémoire> ─► API externe
  ─► succès : invalidateQueries({ queryKey: ['profile'] }) + toast
  ─► 401 : renouvellement (D24) puis rejeu une seule fois ; échec → logout local → /login
  ─► autre erreur : ApiError ─► clé i18n `errors.<code|status>` ─► toast ou setError par champ
```

**Login / logout :**
```
LoginForm ─► POST /api/auth/login { email, password }  (vérif. Origin + Content-Type JSON)
  ─► server/auth-api ─► POST {API}/auth/login
  ─► Set-Cookie refresh (httpOnly; Secure; SameSite=Strict; Path=/api/auth; Max-Age=refreshExpiresIn)
  ─► Set-Cookie indicateur `auth_hint=1` (httpOnly; SameSite=Lax; Path=/; même Max-Age)
  ─► réponse { accessToken, expiresAt, user } → mémoire → router.replace(callbackUrl interne)

Logout ─► POST /api/auth/logout ─► {API}/auth/logout (best-effort) ─► suppression des deux cookies
       ─► client : token effacé, queryClient.clear(), BroadcastChannel "auth" → autres onglets déconnectés
```

**Pourquoi aucune donnée protégée en RSC :** le serveur ne détient que le refresh token. L'utiliser pour chaque rendu ferait tourner le token à chaque navigation et réintroduirait un relais. Les pages protégées rendent donc une coquille, plus des squelettes (`loading.tsx`, Suspense) pendant le chargement côté client. Les données **publiques** (sans auth) peuvent toujours être chargées en RSC.

---

## 5. Repository Structure

```
next-starter/
├─ AGENTS.md                     # source unique des instructions (humains + agents)
├─ CLAUDE.md                     # "@AGENTS.md"
├─ README.md                     # quickstart humain, renvoie à AGENTS.md
├─ .gemini/settings.json         # pointe vers AGENTS.md
├─ .claude/settings.json         # permissions : ask sur `bun add`, deny Read(.env*)
├─ .github/
│  ├─ workflows/ci.yml
│  ├─ pull_request_template.md   # checklist = Definition of Done
│  └─ dependabot.yml
├─ Dockerfile                    # multi-stage, user non-root, output standalone
├─ .dockerignore
├─ docs/
│  ├─ architecture.md
│  ├─ decisions/NNNN-titre.md    # ADR courts (contexte, décision, conséquences)
│  ├─ agents/
│  │  ├─ recipes/*.md            # 10 recettes (§11)
│  │  └─ shared-index.md         # généré par `bun run map`
│  └─ specs/
├─ e2e/
│  ├─ mock-api.ts                # Bun.serve + CORS : /auth/login, /auth/refresh, /auth/logout, /me
│  └─ auth.spec.ts
├─ messages/{fr,en}.json
├─ public/
├─ scripts/
│  ├─ check-agent-docs.ts        # liens/chemins/scripts cités + index à jour
│  └─ map-shared.ts              # génère docs/agents/shared-index.md
├─ src/
│  ├─ app/
│  │  ├─ [locale]/
│  │  │  ├─ layout.tsx           # providers : NextIntl, QueryClient, AuthProvider, Toaster (nonce)
│  │  │  ├─ (public)/login/page.tsx
│  │  │  ├─ (app)/layout.tsx     # <RequireAuth> : attend le statut auth, sinon redirige
│  │  │  ├─ (app)/page.tsx       # tableau de bord d'exemple (profil)
│  │  │  └─ error.tsx  not-found.tsx  loading.tsx
│  │  ├─ api/auth/{login,refresh,logout}/route.ts
│  │  ├─ global-error.tsx
│  │  └─ globals.css             # @import tailwindcss + @theme (tokens)
│  ├─ features/
│  │  ├─ auth/                   # réel : formulaire de login, bouton logout
│  │  │  ├─ components/login-form.tsx (+ .stories.tsx, .browser.test.tsx)
│  │  │  ├─ hooks/use-login.ts (+ .browser.test.ts)
│  │  │  └─ schemas.ts
│  │  └─ profile/                # exemple minimal lecture/écriture : GET /me, PATCH /me
│  │     ├─ api/{queries,mutations}.ts (+ .test.ts)
│  │     ├─ models/profile.ts (+ .test.ts)
│  │     ├─ hooks/  components/
│  │     └─ schemas.ts
│  ├─ components/
│  │  ├─ ui/                     # shadcn (généré)
│  │  └─ *.tsx                   # composants génériques maison (aucun métier)
│  ├─ lib/
│  │  ├─ api-client.ts           # fetch + Bearer + Zod + ApiError + rejeu 401
│  │  ├─ auth/                   # token-store (mémoire), refresh (D24), AuthProvider, useAuth
│  │  ├─ query-client.ts
│  │  ├─ dates.ts  logger.ts  errors.ts  utils.ts
│  ├─ hooks/                     # hooks génériques (créé au premier besoin réel)
│  ├─ models/                    # métier partagé (créé au premier besoin réel)
│  ├─ server/                    # server-only : auth-api.ts, cookies.ts, origin-check.ts
│  ├─ i18n/{routing,navigation,request}.ts
│  ├─ env.ts
│  └─ proxy.ts                   # CSP nonce + i18n + redirection selon auth_hint
├─ .env.example
├─ .oxlintrc.json (ou oxlint.config.ts si overrides générés)
├─ .oxfmtrc.json
├─ commitlint.config.ts
├─ components.json
├─ hk.pkl
├─ next.config.ts
├─ playwright.config.ts
├─ tsconfig.json
├─ vitest.config.ts
├─ .storybook/{main,preview}.ts
├─ .nvmrc                        # 26
└─ package.json                  # "packageManager": "bun@1.4.4"
```

- `features/auth` ne contient que l'UI et le hook. Le mécanisme d'auth est transverse (`lib/auth`, `server/`, `app/api/auth`), car toutes les features en dépendent.
- `profile` est la seule feature d'exemple, volontairement minuscule. Le README indique de l'adapter ou de la supprimer au premier jour d'un projet.

---

## 6. Technology Stack Matrix

Versions vérifiées sur npm le 2026-12-20. On fige la version majeure.mineure à l'init (`^x.y`).

| Techno | Version | Rôle | Pourquoi | Alternative écartée | Risque |
|---|---|---|---|---|---|
| Next.js | 16.5 | App Router, `proxy.ts`, Route Handlers | Exigé | — | CSP nonce ⇒ toutes les pages en rendu dynamique |
| React | 19.3 | UI ; React Compiler activé | Exigé | — | Compiler : vérifier RHF (`watch`) |
| TypeScript | 5.9 | Typage strict | La 7.x n'expose plus d'API JS (pas de `main`), dont dépendent la vérification de types de `next build` et Storybook docgen | 7.1 (migration quand Next la supporte) | Faible |
| Bun | 1.4.4 | Install, scripts | Exigé | pnpm | `bun test` ≠ Vitest (piège documenté) |
| Node | 26 LTS | Runtime de Next | Runtime de référence de Next | `next --bun` | Faible |
| TanStack Query | 5.108 | Cache client, mutations, états | Exigé | SWR | Faible |
| Zod | 4.6 | Validation partout | Exigé | — | Import `zod`, jamais `zod/v4` |
| react-hook-form | 7.94 + `@hookform/resolvers` | Formulaires | Mature, en place chez paynah | TanStack Form | Faible |
| Tailwind CSS | 4.3 | Styles, tokens `@theme` | Exigé | — | Faible |
| shadcn | 4.24 (CLI) | Composants dans `components/ui` | Exigé ; code possédé | — | Une seule source de primitives (`radix-ui`) |
| CVA, sonner | via shadcn | Variantes, toasts | Standard shadcn | — | sonner : styles inline → `style-src 'unsafe-inline'` |
| Storybook | 11.0 `@storybook/nextjs-vite` | Doc + tests de composants | Exigé ; peers OK (next ^16, TS ^5.9) | — | Faible |
| next-intl | 4.17 | i18n, routes localisées | Exigé | — | Middleware à composer avec la CSP dans `proxy.ts` |
| @lingual/i18n-check | 0.9 | Clés manquantes / inutilisées | Exigé | — | Pré-1.0 |
| date-fns | 4.4 | Seule lib de dates | Exigé (strict) | — | — |
| @t3-oss/env-nextjs | 0.13 | Env typé et validé | Exigé | — | Pré-1.0 mais stable |
| Vitest | 5.1 (+ `@vitest/browser-playwright`, `vitest-browser-react`, `@vitest/coverage-v8`) | Unit + Browser Mode | Exigé | Jest | Faible |
| Playwright | 1.66 | E2E (1 parcours) + provider Browser Mode | Un seul binaire navigateur | Cypress | Faible |
| Oxlint | 1.98 | Lint + frontières | Exigé | ESLint | Pas de parité ESLint complète, non recherchée |
| oxfmt | 0.83 | Format | Même toolchain qu'Oxlint | Prettier | Pré-1.0 → repli Prettier |
| hk | 2.18 | Git hooks | Exigé | husky | Binaire externe (brew/mise) |
| commitlint | 21.3 + config-conventional | commit-msg | Exigé | — | — |
| ~~tRPC~~ | — | — | Retiré (D21), conservé pour le monorepo | — | — |

**Doublons éliminés :** lint-staged (hk), axios (fetch), pino (logger maison), Auth.js/Better Auth/jose (route handlers + cookie opaque), tRPC/Server Actions (appels directs), dayjs (date-fns), Jest (Vitest), ESLint/Prettier (oxc).

---

## 7. Dependency Map

**Runtime**
- `next`, `react`, `react-dom`
- `@tanstack/react-query`, `zod`, `server-only`
- `next-intl`, `date-fns`, `@t3-oss/env-nextjs`
- `react-hook-form`, `@hookform/resolvers`
- `class-variance-authority`, `clsx`, `tailwind-merge`, `radix-ui`, `lucide-react`, `sonner`

**Dev**
- `typescript@~5.9`, `@types/react`, `@types/react-dom`, `@types/node`
- `tailwindcss`, `@tailwindcss/postcss`
- `oxlint`, `oxfmt`
- `vitest`, `@vitest/browser-playwright`, `vitest-browser-react`, `@vitest/coverage-v8`, `playwright`, `@playwright/test`
- `storybook`, `@storybook/nextjs-vite`, `@storybook/addon-a11y`, `@storybook/addon-docs`, `@storybook/addon-vitest`
- `@lingual/i18n-check`, `@commitlint/cli`, `@commitlint/config-conventional`
- `@tanstack/react-query-devtools` (chargé seulement en dev)

**Hors npm :** `hk` (brew/mise). `prepare` lance `hk install` s'il est présent, sinon affiche un avertissement **sans échouer** (la CI n'en a pas besoin).

**Politique d'ajout :** toute nouvelle dépendance runtime demande une ligne d'ADR (besoin, alternatives, maintenance) et une PR dédiée. `.claude/settings.json` met `bun add` en `ask`. Pour les autres agents, la règle est écrite dans `AGENTS.md` et vérifiée en review.

**Option conditionnelle :** si l'API externe publie un OpenAPI, `openapi-typescript` (dev) + `openapi-fetch` peuvent remplacer les schémas de réponse écrits à la main. C'est une décision de projet, par ADR ; elle n'est pas dans le starter.

---

## 8. Conventions par sujet

### 8.1 Données : TanStack Query + `api/` de feature (D25)
- **Responsabilités :**
  - `lib/api-client.ts` = transport (URL, Bearer, timeout, parse Zod, erreurs, rejeu 401) ;
  - `features/<f>/api/` = un endpoint = une fonction typée ;
  - TanStack Query = cache, états, invalidation.
  - Aucune autre couche : pas de `services/`, pas de repository.
- **`api/queries.ts`** : fabriques `queryOptions`, une par ressource.
  ```
  profileQueries.all()  → ['profile']
  profileQueries.me()   → queryOptions({ queryKey: ['profile', 'me'], queryFn: getMe })
  ```
- **`api/mutations.ts`** : fonctions de mutation (`updateName(input)`), consommées par `useMutation` dans les hooks.
- **Clés :** `['<feature>', '<ressource>', params?]`. Le 1er segment = le nom du dossier de feature (vérifié en review et par la recette). Pas de librairie de fabrique de clés.
- **Invalidation :**
  - dans le hook de mutation : `invalidateQueries({ queryKey: profileQueries.all() })` ;
  - pour une autre feature : `invalidateQueries({ queryKey: ['dashboard'] })` par préfixe littéral, sans import (couplage par convention, pas par code).
- **QueryClient** (`lib/query-client.ts`) :
  - `staleTime: 30_000` ;
  - pas de retry sur les 4xx ;
  - queries des pages protégées avec `enabled: status === "authenticated"`, ou montées sous `<RequireAuth>`.
- **Logout :** `queryClient.clear()`.

### 8.2 `lib/api-client.ts`
- `fetch` natif vers `env.NEXT_PUBLIC_API_URL`, `AbortSignal.timeout(10_000)`, `credentials: "omit"` (aucun cookie envoyé à l'API).
- Signature : `api.get(path, schema)` / `api.post|patch|delete(path, body, schema)`. Réponse **toujours** parsée par Zod ; une divergence lève `InvalidApiResponseError`.
- Ajoute `Authorization: Bearer` depuis `lib/auth/token-store`.
- Sur 401 : attend le renouvellement (D24), rejoue **une seule fois**, puis passe en logout local.
- Erreurs normalisées : `ApiError { status, code?, message?, fieldErrors? }`.
  - Format attendu de l'API : `{ code?, message?, fieldErrors?: Record<string, string[]> }`.
  - Si l'API d'un projet diffère, seul le normaliseur change.
- Traduction : `errors.<code>` si le code est connu, sinon `errors.http.<status>`, sinon `errors.unknown`. Le message brut de l'API n'est jamais affiché tel quel.

### 8.3 Authentification (D21, D22, D23, D24)

**Côté serveur** (`app/api/auth/*`, `server/`) :
- `server/auth-api.ts` est **le** fichier à adapter par projet. Il implémente le contrat de référence :
  - `POST /auth/login` `{ email, password }` → `{ accessToken, refreshToken, expiresIn, refreshExpiresIn, user: { id, displayName, email } }` (durées en secondes) ;
  - `POST /auth/refresh` `{ refreshToken }` → même forme. **Hypothèse pire cas : le refresh token tourne** ;
  - `POST /auth/logout` `{ refreshToken }` → 204 ;
  - `GET /me` → `{ id, displayName, email }`.
- Cookies (`server/cookies.ts`) :
  - `refresh_token` : `httpOnly; Secure; SameSite=Strict; Path=/api/auth; Max-Age=refreshExpiresIn`, préfixe `__Secure-` en production. Le chemin restreint fait qu'il n'est envoyé qu'aux 3 routes d'auth ;
  - `auth_hint=1` : `httpOnly; SameSite=Lax; Path=/`, même Max-Age. **Aucune valeur sensible** : il ne sert qu'aux redirections du proxy. Le falsifier ne donne accès qu'à une coquille vide, car les données exigent un access token valide côté API.
- Les trois routes :
  - rejettent toute requête dont l'`Origin` ≠ `NEXT_PUBLIC_APP_URL` ou dont le `Content-Type` n'est pas JSON (CSRF) ;
  - valident le corps par Zod ;
  - renvoient des erreurs génériques au login (pas d'énumération de comptes) ;
  - `Cache-Control: no-store`.
- Refresh refusé ou expiré → suppression des deux cookies → 401.
- Rate limiting : délégué à l'API externe.

**Côté client** (`lib/auth/`) :
- `token-store.ts` : variable de module (`accessToken`, `expiresAt`) + abonnement (`useSyncExternalStore`). Jamais `localStorage` / `sessionStorage` (règle Oxlint n°7).
- `AuthProvider` :
  - au montage : refresh silencieux (le token en mémoire disparaît à chaque rechargement) ;
  - statut `loading | authenticated | anonymous` ;
  - expose `useAuth()` → `{ status, user, login, logout }`.
- **Renouvellement (D24) :**
  - **proactif :** programmé à `expiresAt − 60 s` ;
  - **réactif :** sur un 401 de l'API ;
  - **dans un onglet :** une seule promesse en vol, partagée par toutes les requêtes qui attendent ;
  - **entre onglets :** `navigator.locks.request("auth-refresh", …)` sérialise les refresh. Le cookie étant commun aux onglets, l'onglet suivant envoie déjà le refresh token tourné. Plus de course de rotation ;
  - **logout :** diffusé via `BroadcastChannel("auth")`.
- `<RequireAuth>` (dans `(app)/layout.tsx`) : squelette pendant `loading`, redirection vers `/login?callbackUrl=` si `anonymous`.
- `callbackUrl` : acceptée uniquement si c'est un chemin interne (commence par `/`, pas par `//`).

**Proxy** (`proxy.ts`) :
- génère le nonce et l'en-tête CSP ;
- compose le middleware next-intl ;
- redirige vers `/login` les routes `(app)` sans `auth_hint`, et vers `/` la page `/login` avec `auth_hint`.

**Permissions :** pas de RBAC dans le starter. Point d'extension : `user.roles` dans la réponse d'auth, plus un helper `can(user, action)` dans `models/`. La vraie barrière reste l'API.

**Prérequis côté API externe (documentés dans le README) :**
- CORS : `Access-Control-Allow-Origin: <origine de l'app>`, `Allow-Headers: Authorization, Content-Type`, sans `credentials`.
- Access token de courte durée (5 à 15 min recommandés).
- Idéalement, une fenêtre de grâce de quelques secondes sur l'ancien refresh token après rotation.

### 8.4 CSP stricte (D22)
- **Construite dans `proxy.ts`, avec un nonce aléatoire par requête.** Next applique automatiquement le nonce à ses scripts quand l'en-tête est présent.
  ```
  default-src 'self';
  script-src 'self' 'nonce-<n>' 'strict-dynamic';        (+ 'unsafe-eval' en dev uniquement)
  style-src 'self' 'unsafe-inline';
  connect-src 'self' <origine NEXT_PUBLIC_API_URL>;
  img-src 'self' data: blob:;   font-src 'self';
  object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';
  upgrade-insecure-requests
  ```
- `style-src 'unsafe-inline'` est une concession assumée (styles inline de sonner, Radix, next-intl). L'injection de style est un risque bien plus faible que l'injection de script. ADR.
- **Conséquence :** toutes les pages passent en rendu dynamique (pas de pages statiques, pas d'ISR). C'est acceptable pour une app authentifiée ; si un projet a des pages marketing statiques, c'est un ADR de projet.
- Composants de tiers et scripts externes : interdits par défaut. Un ajout = ADR + mise à jour de la CSP.
- Autres en-têtes (`next.config.ts`) : `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` minimal.
- `dangerouslySetInnerHTML` : interdit par Oxlint (`react/no-danger`), sauf dérogation commentée.

### 8.5 Env (`src/env.ts`)
- **server :**
  - `API_URL` : `z.url()` (appels d'auth côté serveur ; souvent identique à la valeur publique) ;
  - `LOG_LEVEL` : `enum debug|info|warn|error`, défaut `info` ;
  - `NODE_ENV` : `development|test|production`.
- **client :**
  - `NEXT_PUBLIC_APP_URL` : `z.url()` (contrôle d'Origin, CSP) ;
  - `NEXT_PUBLIC_API_URL` : `z.url()`.
- **Options :** `emptyStringAsUndefined: true`. `SKIP_ENV_VALIDATION` est réservé au lint et au build Docker. Validation au démarrage : `next.config.ts` importe `./src/env`.
- **Nommage :** `SCREAMING_SNAKE`. `NEXT_PUBLIC_` est réservé aux valeurs non secrètes.
- **Fichiers :** `.env.example` commité, `.env.local` ignoré, `.env.e2e` commité **sans secret** (il n'y a plus de secret de session).

### 8.6 i18n
- **Locales :** `fr` (par défaut), `en`. Routing `localePrefix: "as-needed"`.
- **Fichiers :** `messages/<locale>.json`. Namespaces de premier niveau : `common`, `errors`, puis un par feature (`auth`, `profile`).
- **Clés :** camelCase, profondeur maximale 3 (`auth.login.submit`).
- **Typage :** augmentation de `AppConfig` de next-intl (`Messages` = typeof `fr.json`, `Locale`).
- **Contrôle :** `i18n-check --locales messages --source fr --format next-intl` (manquantes/invalides) + `--unused src`, dans `bun check` et en CI.
- **Non traduisible :** codes, identifiants, URLs, noms de marque restent dans le code ou dans `lib/constants.ts`.

### 8.7 Dates
- **date-fns uniquement.** `lib/dates.ts` expose `formatDate(date, pattern, locale)` (table `{ fr, en: enUS }`), `parseApiDate(iso)` et les helpers de comparaison réellement utilisés.
- On **n'utilise pas** le formatage de dates de next-intl, pour garder un seul mécanisme.
- **Transport :** l'API envoie des chaînes ISO, transformées en `Date` par le schéma Zod (`z.iso.datetime().transform(parseISO)`).
- **Fuseaux :** UTC au transport, fuseau du navigateur à l'affichage. `@date-fns/tz` n'est ajouté qu'au premier besoin réel.

### 8.8 Formulaires
- Le schéma Zod de `features/<f>/schemas.ts` sert à `zodResolver` **et** à typer le corps envoyé par `api/mutations.ts`.
- Le hook de feature possède `useForm` + `useMutation` + le mapping de `ApiError.fieldErrors` vers `setError`. Le composant ne fait qu'afficher.
- Les composants de champ viennent du `Form` de shadcn.

### 8.9 Erreurs (récapitulatif)
- **Routes d'auth :** erreurs de l'API → réponse générique + logger (jamais de token ni de mot de passe dans les logs).
- **Client :**
  - `ApiError` → clé i18n (§8.2) ;
  - mutations → toast ou erreurs de champ ;
  - queries → `error.tsx` du segment ;
  - `global-error.tsx` en dernier recours.
- **Un seul module** `lib/errors.ts`.

---

## 9. Naming Conventions

| Élément | Convention | Exemple |
|---|---|---|
| Fichiers et dossiers | kebab-case | `login-form.tsx`, `use-login.ts` |
| Composants | PascalCase, export nommé (sauf `page`/`layout`, qui exportent par défaut) | `export function LoginForm` |
| Hooks | `use-<action>.ts` → `useAction` | `use-update-name.ts` |
| Fonctions d'API | verbe + ressource, dans `api/queries.ts` / `api/mutations.ts` | `getMe`, `updateName` |
| Fabriques de queries | `<feature>Queries` | `profileQueries.me()` |
| Query keys | `['<feature>', '<ressource>', params?]` | `['profile', 'me']` |
| Models | `models/<entité>.ts` ; fonctions = verbe + objet ; types de domaine en PascalCase | `Profile`, `toProfile(dto)`, `formatDisplayName(p)` |
| Schémas Zod | `<chose>Schema`, type `<Chose>` inféré | `loginInputSchema`, `LoginInput` |
| Tests | `*.test.ts` (node), `*.browser.test.tsx` (navigateur), `e2e/*.spec.ts` | |
| Stories | `<composant>.stories.tsx`, colocalisée | |
| Constantes | `SCREAMING_SNAKE` | `REFRESH_COOKIE` |
| Clés i18n | camelCase, namespace = feature | `profile.form.nameLabel` |
| Branches | `<type>/<sujet-court>` | `feat/profile-avatar` |
| Imports | alias `@/*` → `src/*` ; relatif uniquement à l'intérieur d'une feature | |
| Barrels | **interdits** (aucun `index.ts` de réexport) | |

Code en anglais ; contenu utilisateur via i18n ; docs en français.

---

## 10. Testing Strategy

| Type | Outil / projet | Cible | Placement |
|---|---|---|---|
| Unitaire | Vitest `unit` (node) | **`models/` en priorité**, schémas, normalisation d'erreurs, `api-client` (fetch simulé via `vi.stubGlobal`), logique de refresh (promesse unique, rejeu), contrôle d'Origin, cookies | `*.test.ts` colocalisé |
| Route Handlers | Vitest `unit` | Les 3 routes d'auth appelées avec une `Request`, `auth-api` simulé | `app/api/auth/*/route.test.ts` |
| Hooks | Vitest `browser` | Hooks avec Query (wrapper `QueryClient`), fonctions `api/` simulées par `vi.mock` | `*.browser.test.ts` |
| Composants | Vitest `browser` + `vitest-browser-react` | Interactions, a11y (rôles, labels) | `*.browser.test.tsx` |
| Stories | Vitest `storybook` (addon-vitest) | Chaque story doit rendre ; addon-a11y en mode `error` | `*.stories.tsx` |
| E2E | Playwright | **Un** parcours : login → page protégée → rechargement (refresh silencieux) → logout, contre `e2e/mock-api.ts` ; vérifie aussi l'en-tête CSP | `e2e/*.spec.ts` |

- **Browser Mode ≠ E2E.** Browser Mode monte un composant isolé dans un vrai Chromium. L'E2E traverse `proxy.ts`, la CSP, les cookies, les routes d'auth et l'API mock en CORS.
- **Couverture :** v8, `include: ["src/**"]`. Exclusions : `src/components/ui/**` (généré), `**/*.stories.tsx`, `src/app/**/{layout,page}.tsx`. **Seuil 80 %** lignes/fonctions/branches, sur `unit` + `browser`.
- **Isolation :** valeurs par défaut de Vitest (isolate activé). Pas de MSW, pas de harnais maison.
- **TDD :** recommandé dans les recettes (test rouge → implémentation → refactor).

---

## 11. AI-Agent Instructions Architecture

### 11.1 Fichiers
| Fichier | Contenu | Lu par |
|---|---|---|
| `AGENTS.md` | Source unique (§11.2) | Codex, Cursor, Copilot (agent), Jules, etc. nativement |
| `CLAUDE.md` | `@AGENTS.md` (une ligne) | Claude Code |
| `.gemini/settings.json` | Pointe le fichier de contexte vers `AGENTS.md` (clé exacte à vérifier à l'implémentation) | Gemini CLI |
| `docs/agents/recipes/*.md` | Recettes de tâches | Tous, via la table d'`AGENTS.md` |
| `docs/agents/shared-index.md` | Inventaire généré du code partagé | Tous, avant d'écrire une fonction |
| `docs/architecture.md`, `docs/decisions/*` | Le pourquoi | Tous, à la demande |
| `.claude/settings.json` | `ask` : `Bash(bun add:*)`, `Bash(bun remove:*)` ; `deny` : `Read(.env*)` sauf `.env.example` | Claude Code |

- Pas de `.cursor/rules/` ni de `.github/copilot-instructions.md`. Si l'implémentation montre qu'un outil ne lit pas `AGENTS.md`, on ajoute un fichier pointeur d'**une ligne** (jamais une copie).
- Aucun symlink.

### 11.2 Plan d'`AGENTS.md` (~150 lignes max)
1. Ce qu'est le projet (3 lignes) + carte des dossiers (§5 abrégé).
2. Commandes (§12), avec l'avertissement `bun run test` ≠ `bun test`.
3. Couches et règles d'import (§4.1), « où créer quoi », remontée du code (D19).
4. Conventions (§9), en résumé, dont les query keys.
5. Sécurité :
   - access token en mémoire uniquement ;
   - aucun script tiers sans ADR (CSP) ;
   - pas de `dangerouslySetInnerHTML` ;
   - pas de `process.env` ;
   - Zod à chaque frontière ;
   - pas de secret dans les logs.
6. Dépendances : interdit d'en ajouter sans demande explicite + ADR.
7. Table des recettes + renvoi vers `shared-index.md` (« vérifier avant d'écrire »).
8. Definition of Done (§14).

### 11.3 Recettes (`docs/agents/recipes/`)
`new-feature.md`, `new-component.md`, `new-endpoint.md` (brancher un endpoint de l'API externe : schéma → `api/` → `queryOptions` → hook), `new-test.md`, `fix-bug.md` (reproduire par un test d'abord), `refactor-feature.md`, `promote-shared-code.md` (D19), `add-translation.md`, `adapt-auth-contract.md` (adapter `server/auth-api.ts` à l'API d'un projet), `review-pr.md`.

Chaque recette suit le même format : **Quand**, **Fichiers** (chemins exacts), **Étapes**, **Test à écrire**, **Commande de vérification**, **Pièges**. Maximum ~60 lignes.

### 11.4 Vérifiabilité
- Les règles d'architecture et de sécurité sont des règles Oxlint (§4.1), pas de la prose.
- `scripts/check-agent-docs.ts` (`bun run check:agents`, dans `bun check` et en CI) vérifie que :
  - chaque chemin cité entre backticks dans `AGENTS.md` et les recettes existe ;
  - chaque script `bun run x` cité existe dans `package.json` ;
  - `shared-index.md` correspond à la sortie de `bun run map`.
- Une feature reste compréhensible seule : `AGENTS.md` + la feature + `shared-index.md`. Un `README.md` de feature n'est écrit que si le domaine l'exige.

---

## 12. Developer Experience Commands

| Commande | Effet |
|---|---|
| `bun install` | Dépendances ; `prepare` → `hk install` (avertissement si hk est absent) |
| `bun dev` | `next dev` |
| `bun run mock:api` | API mock (`e2e/mock-api.ts`) pour développer sans backend |
| `bun run build` / `bun start` | Build / serveur de prod (`output: "standalone"`) |
| `bun lint` / `bun run lint:fix` | Oxlint |
| `bun format` / `bun run format:check` | oxfmt |
| `bun typecheck` | `tsc --noEmit` |
| `bun run test` | Vitest projet `unit` |
| `bun run test:browser` | Vitest projets `browser` + `storybook` |
| `bun run test:coverage` | `unit` + `browser` avec seuils |
| `bun run test:e2e` | Playwright (démarre le mock et l'app) |
| `bun storybook` / `bun run storybook:build` | Storybook |
| `bun run i18n:check` | i18n-check (manquantes + inutilisées) |
| `bun run map` | Régénère `docs/agents/shared-index.md` |
| `bun run check:agents` | Intégrité des docs agents + index à jour |
| `bun check` | `format:check` → `lint` → `typecheck` → `i18n:check` → `check:agents` → `test:coverage` |

### 12.1 Git hooks (`hk.pkl`)
- **pre-commit :** oxfmt (`--write`, re-stage) + `oxlint --fix`, **sur les fichiers staged uniquement**.
- **commit-msg :** commitlint.
- **pre-push :** `typecheck` + `test` (projet unit).
- Rien n'est exécuté deux fois. Les tests browser, l'E2E, le build et l'image Docker tournent en CI.

### 12.2 CI (`.github/workflows/ci.yml`)
Un seul workflow, sur PR et sur `main` :
1. setup Bun + cache ;
2. `bun install --frozen-lockfile` ;
3. `bun audit` ;
4. `bun check` (Chromium Playwright installé pour Browser Mode) ;
5. `bun run build` ;
6. `bun run test:e2e` ;
7. `docker build` (vérifie que l'image se construit, sans push).

Actions épinglées par SHA. Dependabot avec un délai de 7 jours avant les mises à jour. Pas de déploiement ni de push d'image : ils sont propres à chaque projet.

---

## 13. Git Workflow
- **Branches :** trunk-based. `main` est protégée ; branches courtes `<type>/<sujet>` ; squash merge.
- **Commits :** Conventional Commits.
  - Types : `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `chore`, `ci`, `build`, `revert`.
  - Scope optionnel = nom de la feature.
  - En-tête ≤ 100 caractères.
- **PR :** template qui reprend la Definition of Done ; la CI verte est obligatoire.
- **Versioning du starter :** tags `vX.Y.Z` + `CHANGELOG.md` manuel.

---

## 14. Definition of Done

**Pour une feature (projet basé sur le starter) :**
- [ ] Respecte les couches (§4.1) ; aucune erreur Oxlint.
- [ ] Réponses de l'API validées par Zod dans `api/` ; query keys conformes (§8.1).
- [ ] Tests : `models/` et `api/` (unit), hooks/composants (browser) ; couverture ≥ 80 %.
- [ ] Composants partagés ou réutilisables : une story, sans violation a11y.
- [ ] Textes en i18n dans toutes les locales ; `i18n:check` vert.
- [ ] Aucune nouvelle dépendance ni script tiers sans ADR.
- [ ] `bun check` vert ; build OK.
- [ ] `shared-index.md` régénéré si du code a été remonté.

**Pour le starter lui-même :**
- [ ] Clone neuf → `bun install` → `bun dev` + `bun run mock:api` → login, page protégée, rechargement sans re-login, logout (y compris dans un 2e onglet).
- [ ] `bun check`, `bun run build`, `bun run test:e2e` et `docker build` sont verts en local et en CI.
- [ ] La CSP est présente avec un nonce ; aucune violation CSP dans la console sur le parcours E2E.
- [ ] Aucun token dans `localStorage`, `sessionStorage` ni dans un cookie lisible par JS (vérifié en E2E).
- [ ] Les règles de frontière échouent sur une violation volontaire (test manuel documenté).
- [ ] Un agent (Claude Code et au moins un autre) crée une feature via `new-feature.md` sans enfreindre une règle.

---

## 15. Implementation Roadmap

| Phase | Contenu | Vérification de sortie |
|---|---|---|
| 0. Scaffold | `create-next-app` (bun, TS, Tailwind, App Router, `src/`), Node 26, `packageManager`, tsconfig strict (`noUncheckedIndexedAccess`, `noImplicitOverride`, `noUnusedLocals/Parameters`), alias `@/*`, `git init` | `bun dev` + `bun run build` |
| 1. Qualité | Oxlint (règles §4.1), oxfmt, hk, commitlint, scripts, CI squelette | Violation volontaire → erreur ; commit invalide refusé |
| 2. Fondations | `env.ts`, next-intl, `proxy.ts` (CSP nonce + i18n), en-têtes, `dates.ts`, `logger.ts`, `errors.ts` | Changer de locale ; CSP présente sans violation ; env invalide → échec au démarrage |
| 3. Données | `api-client.ts`, `query-client.ts`, provider Query, `e2e/mock-api.ts` (CORS) | Tests unitaires de l'api-client (Bearer, Zod, erreurs) |
| 4. Auth | `server/{auth-api,cookies,origin-check}.ts`, 3 routes, `lib/auth/*` (store, refresh + Web Locks, AuthProvider, RequireAuth), feature `auth` | Tests unitaires routes + refresh ; login/rechargement/logout manuels contre le mock |
| 5. UI | shadcn init (`components/ui`), tokens, Storybook + a11y, feature `profile` | Stories qui rendent ; a11y OK |
| 6. Tests | Projets Vitest (unit/browser/storybook), couverture 80 %, Playwright E2E | `bun check` + `test:e2e` verts |
| 7. Agents | `AGENTS.md`, `CLAUDE.md`, `.gemini`, `.claude/settings.json`, 10 recettes, `map` + `check:agents`, ADR (D1–D25, variante cookie-API, `style-src`), `architecture.md`, README | `check:agents` vert ; essai d'agent (DoD) |
| 7b. Docker | `Dockerfile`, `.dockerignore`, étape CI | `docker build` + `docker run` → page de login |
| 8. Recette finale | DoD du starter (§14) sur un clone neuf | Tout vert |

---

## 16. Laissé au builder
- Le mécanisme exact des frontières dans Oxlint (`.oxlintrc.json` statique ou `oxlint.config.ts` qui génère un override par feature, comme chez paynah). L'exigence seule est fixée : une violation = une erreur.
- Le contenu exact de `hk.pkl`, `commitlint.config.ts` et des options d'oxfmt.
- La forme exacte des réponses de l'API mock, à condition qu'elle reste conforme à `auth-api.ts`.
- Les composants shadcn installés au départ : seulement ceux qu'utilisent `auth` et `profile` (button, input, label, form, card, sonner).
- Les noms de cookies et la route de login sont des constantes (`server/cookies.ts`, `i18n/routing.ts`). Le starter est copié dans un projet neuf : pas de configuration par env.
- Le repli si `navigator.locks` est indisponible (navigateurs très anciens) : promesse unique par onglet seulement, avec un commentaire `shortcut:`.
