# AGENTS.md — next-starter (standalone)

Socle Next.js 16 (App Router, React 19, TypeScript strict) qui consomme une **API externe**.
Next ne fait que l'authentification (3 Route Handlers) et le rendu ; le navigateur appelle l'API directement.
Source unique des instructions pour tous les agents. Le pourquoi : `docs/architecture.md`, `docs/decisions/`.

```
src/app/[locale]/        pages, layouts, error/not-found/loading ((app)/ protégé, (public)/login)
src/app/api/auth/        routes login, refresh, logout (seul code serveur métier)
src/features/<f>/        components/ hooks/ api/ models/ schemas.ts — une feature = un dossier
src/components/ui/       shadcn (généré, ne pas éditer à la main)
src/lib/                 utilitaires purs, api-client, errors, logger, dates, auth client (token en mémoire)
src/server/              server-only : auth-api (contrat d'auth), cookies, origin-check
src/env.ts  src/proxy.ts env typé ; proxy = nonce CSP + i18n + redirections
messages/                fr.json (source), en.json
e2e/                     mock-api.ts (API mock, port 4010) + parcours Playwright
docs/agents/             recettes + shared-index.md (généré)
```

## Commandes

| Commande                        | Effet                                                           |
| ------------------------------- | --------------------------------------------------------------- |
| `bun install`                   | dépendances + hooks git (hk)                                    |
| `bun dev` / `bun run mock:api`  | app (port 3000) / API mock (port 4010)                          |
| `bun lint` / `bun run lint:fix` | Oxlint (frontières d'architecture incluses)                     |
| `bun format`                    | oxfmt                                                           |
| `bun typecheck`                 | `next typegen` + `tsc --noEmit`                                 |
| `bun run test`                  | Vitest, projet `unit` (node)                                    |
| `bun run test:browser`          | Vitest, projets `browser` + `storybook` (Chromium)              |
| `bun run test:coverage`         | `unit` + `browser`, seuil 80 %                                  |
| `bun run test:e2e`              | Playwright (démarre mock + build + app)                         |
| `bun run i18n:check`            | clés manquantes ou inutilisées                                  |
| `bun run map`                   | régénère `docs/agents/shared-index.md`                          |
| `bun run check:agents`          | chemins et scripts cités dans ces docs + index à jour           |
| `bun check`                     | tout ce qui précède sauf e2e : à lancer avant de rendre la main |

**`bun run test` ≠ `bun test`.** `bun test` lance le runner de Bun, qui ne lit pas la config Vitest et échoue.

## Couches et règles d'import

| Couche                              | Rôle                                        | Peut importer                                                                |
| ----------------------------------- | ------------------------------------------- | ---------------------------------------------------------------------------- |
| `features/<f>/components/`          | rendu seul                                  | ses hooks/, `import type` de ses models/, `@/components`, `@/lib`, `@/hooks` |
| `features/<f>/hooks/`               | relient Query/formulaires aux models        | ses api/, models/, schemas.ts ; `@/lib`, `@/hooks`                           |
| `features/<f>/api/`                 | un endpoint = une fonction + `queryOptions` | ses models/, schemas.ts ; `@/lib/api-client.ts`                              |
| `features/<f>/models/`              | métier pur : types, règles, mappers         | schemas.ts (types), `@/models`, `@/lib` purs                                 |
| `features/<f>/schemas.ts`           | Zod : DTO de l'API, formulaires             | `zod`, `@/lib` purs                                                          |
| `src/{components,lib,hooks,models}` | commun, **sans métier** (sauf `src/models`) | jamais features/                                                             |
| `src/server/`                       | server-only                                 | importé seulement par `src/app/api/` et `src/proxy.ts`                       |

Règles dures, en erreur Oxlint (`oxlint.config.ts`, testées par `scripts/lint-rules.test.ts`) :

- une feature n'importe jamais une autre feature ; à l'intérieur, imports relatifs ; ailleurs, alias `@/` ;
- models/ pur : ni `react`, ni `next/*`, ni api-client, ni auth, ni `../hooks`, `../components`, `../api` ;
- `process.env` interdit hors de `src/env.ts` ; `console.*` interdit hors de `src/lib/logger.ts` ;
- interdits : `axios`, `dayjs`, `moment`, `luxon`, `zod/v4` ; aucun barrel (index.ts de réexport).

**Où créer quoi :** une page → `src/app/[locale]/(app)/` ; tout le reste naît dans sa feature.
**Remontée du code :** quand une **2e** feature a besoin d'un code, Oxlint refuse l'import inter-feature.
Ne pas contourner : suivre `docs/agents/recipes/promote-shared-code.md` (utilitaire → `src/lib/`,
métier → `src/models/<domaine>/`, UI → `src/components/`, hook → `src/hooks/<nom>.ts`), puis `bun run map`.

## Conventions

- Fichiers kebab-case ; composants PascalCase en export nommé (`page`/`layout` : export par défaut).
- Hooks `use-<action>.ts` ; fonctions d'API verbe + ressource (`getMe`, `updateName`).
- Query keys `['<feature>', '<ressource>', params?]` via une fabrique `<feature>Queries` dans api/queries.ts
  (`profileQueries.all()` → `['profile']`). Invalidation par préfixe `['<feature>']`, sans importer l'autre feature.
- Schémas Zod `<chose>Schema`, type inféré `<Chose>`. Constantes `SCREAMING_SNAKE`.
- Tests : `*.test.ts` (node), `*.browser.test.tsx` (Chromium), `e2e/*.spec.ts`. Stories colocalisées.
- Textes visibles via next-intl, clés camelCase, namespace = feature. Dates : `src/lib/dates.ts` (date-fns) seulement.
- Formulaires : react-hook-form + zodResolver ; champs shadcn `Field` + `Controller`. Le hook possède
  `useForm` + `useMutation` ; le composant affiche.
- Erreurs : `ApiError` → `errorMessageKey()` de `src/lib/errors.ts` → clé `errors.*`. Jamais le message brut de l'API.
- Code en anglais, docs en français. Commits Conventional Commits (`feat(profile): …`).

## Sécurité

- L'access token vit **en mémoire** (`src/lib/auth/token-store.ts`) : jamais `localStorage`,
  `sessionStorage` ni cookie lisible par JS. Le refresh token reste dans un cookie httpOnly.
- CSP stricte avec nonce (`src/proxy.ts`) : aucun script ni composant tiers sans ADR et mise à jour de la CSP.
- Pas de `dangerouslySetInnerHTML`.
- Pas de `process.env` : lire `env` depuis `@/env.ts` ; une nouvelle variable s'ajoute dans `src/env.ts` et `.env.example`.
- Zod à chaque frontière : réponses de l'API (`api.get(path, schema)`), corps des routes, formulaires.
- Aucun token, mot de passe ni secret dans les logs ; passer par `src/lib/logger.ts`.

## Dépendances

Interdit d'ajouter ou de retirer une dépendance sans demande explicite de l'humain **et** un ADR
dans `docs/decisions/`. Vérifier d'abord ce que le projet fournit déjà.

## Recettes

Avant d'écrire une fonction, chercher dans `docs/agents/shared-index.md` : elle existe peut-être déjà.

| Tâche                         | Recette                                      |
| ----------------------------- | -------------------------------------------- |
| Nouvelle feature              | `docs/agents/recipes/new-feature.md`         |
| Nouveau composant             | `docs/agents/recipes/new-component.md`       |
| Brancher un endpoint de l'API | `docs/agents/recipes/new-endpoint.md`        |
| Écrire un test                | `docs/agents/recipes/new-test.md`            |
| Corriger un bug               | `docs/agents/recipes/fix-bug.md`             |
| Refactorer une feature        | `docs/agents/recipes/refactor-feature.md`    |
| Remonter du code partagé      | `docs/agents/recipes/promote-shared-code.md` |
| Ajouter une traduction        | `docs/agents/recipes/add-translation.md`     |
| Adapter le contrat d'auth     | `docs/agents/recipes/adapt-auth-contract.md` |
| Relire une PR                 | `docs/agents/recipes/review-pr.md`           |

## Definition of Done (feature)

- [ ] Couches respectées ; `bun lint` sans erreur.
- [ ] Réponses de l'API validées par Zod dans api/ ; query keys conformes.
- [ ] Tests : models/ et api/ (unit), hooks et composants (browser) ; couverture ≥ 80 %.
- [ ] Composant réutilisable : une story, sans violation a11y.
- [ ] Textes dans `messages/fr.json` et `messages/en.json` ; `bun run i18n:check` vert.
- [ ] Aucune dépendance ni script tiers sans ADR.
- [ ] `bun check` vert ; `bun run build` OK.
- [ ] `bun run map` relancé si du code a été remonté.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
