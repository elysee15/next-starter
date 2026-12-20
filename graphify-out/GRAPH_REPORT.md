# Graph Report - next-starter (2026-12-21)

## Corpus Check

- 79 files · ~24,842 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 5, .example 1, .lock 1)

## Summary

- 492 nodes · 731 edges · 33 communities (21 shown, 12 thin omitted)
- Extraction: 95% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 32 edges (avg confidence: 0.82)
- Token cost: 377,898 input · 0 output

## Graph Freshness

- Built from commit: `0852d62d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)

- Auth Session Plan
- Architecture & ADRs
- CSP, Config & i18n Pages
- UI Components & Errors
- API Client, Env & Query
- Agent Rules & Recipes
- CI Workflow
- shadcn Config
- TypeScript Config
- Runtime Dependencies
- Dev Dependencies
- Oxlint Boundary Rules
- Package Scripts
- README API Model
- Dependabot Config
- Package Manifest
- Agent Doc Scripts
- cn Utility
- Icons & Toasts
- Formatter Config
- Commitlint Config
- README Tooling
- README Architecture
- Tailwind PostCSS
- Bun Types
- React Types
- React DOM Types
- PostCSS Config

## God Nodes (most connected - your core abstractions)

1. `compilerOptions` - 18 edges
2. `scripts` - 14 edges
3. `next-intl` - 13 edges
4. `react` - 10 edges
5. `next` - 9 edges
6. `Hard architecture rules enforced by Oxlint (section 4.1)` - 9 edges
7. `Browser api-client calling the external API with Bearer token` - 8 edges
8. `Auth Route Handlers /api/auth/login, refresh, logout` - 8 edges
9. `AuthProvider and useAuth (loading, authenticated, anonymous)` - 7 edges
10. `Error normalization (ApiError, normalizeApiError, errorMessageKey)` - 7 edges

## Surprising Connections (you probably didn't know these)

- `Strict CSP with nonce; no third-party script without ADR` --references--> `buildCsp()` [EXTRACTED]
  AGENTS.md → src/lib/csp.ts
- `Generated inventory of shared code (do not edit; regenerate with bun run map)` --references--> `buildCsp()` [EXTRACTED]
  docs/agents/shared-index.md → src/lib/csp.ts
- `Generated inventory of shared code (do not edit; regenerate with bun run map)` --references--> `errorMessageKey()` [EXTRACTED]
  docs/agents/shared-index.md → src/lib/errors.ts
- `Generated inventory of shared code (do not edit; regenerate with bun run map)` --references--> `redact()` [EXTRACTED]
  docs/agents/shared-index.md → src/lib/logger.ts
- `Zod validation at every boundary` --rationale_for--> `api` [EXTRACTED]
  AGENTS.md → src/lib/api-client.ts

## Import Cycles

- None detected.

## Hyperedges (group relationships)

- **Review Focus risk scenarios (five auth edge cases)** — docs_plans_2026_12_20_standalone_starter_rf1_refresh_failure, docs_plans_2026_12_20_standalone_starter_rf2_wake_after_expiry, docs_plans_2026_12_20_standalone_starter_rf3_callback_url, docs_plans_2026_12_20_standalone_starter_rf4_single_replay, docs_plans_2026_12_20_standalone_starter_rf5_upstream_errors [EXTRACTED 1.00]
- **Architecture guardrails (Oxlint boundaries, layers, doc integrity)** — docs_plans_2026_12_20_standalone_starter_architecture_boundaries_oxlint, docs_plans_2026_12_20_standalone_starter_feature_layers, docs_plans_2026_12_20_standalone_starter_shared_index_map, docs_plans_2026_12_20_standalone_starter_check_agent_docs, docs_plans_2026_12_20_standalone_starter_agent_docs [INFERRED 0.75]
- **External API data path (client fetch, Zod validation, typed errors, CORS)** — readme_api_client, readme_tanstack_query_fetch_wrapper, readme_zod_boundary_validation, readme_error_handling, readme_cors_requirement [INFERRED 0.75]
- **Browser-side authentication flow** — docs_specs_2026_12_20_standalone_starter_design_direct_browser_api, docs_specs_2026_12_20_standalone_starter_design_auth_route_handlers, docs_specs_2026_12_20_standalone_starter_design_refresh_cookie, docs_specs_2026_12_20_standalone_starter_design_auth_hint_cookie, docs_specs_2026_12_20_standalone_starter_design_web_locks_refresh, docs_specs_2026_12_20_standalone_starter_design_auth_provider, docs_specs_2026_12_20_standalone_starter_design_api_client, docs_specs_2026_12_20_standalone_starter_design_proxy_ts [INFERRED 0.80]
- **Layer boundary rules (feature layers, pure models, promotion)** — docs_architecture_feature_layers, docs_architecture_import_rules, docs_specs_2026_12_20_standalone_starter_design_layer_hard_rules, docs_specs_2026_12_20_standalone_starter_design_pure_models, docs_specs_2026_12_20_standalone_starter_design_promote_shared_code, docs_specs_2026_12_20_standalone_starter_design_no_barrels [INFERRED 0.80]
- **Auth flow end to end (server contract, cookies, client refresh, guards)** — docs_plans_2026_12_20_standalone_starter_auth_api_upstream, docs_plans_2026_12_20_standalone_starter_auth_route_handlers, docs_plans_2026_12_20_standalone_starter_auth_refresh_cookie, docs_plans_2026_12_20_standalone_starter_refresh_session, docs_plans_2026_12_20_standalone_starter_token_store, docs_plans_2026_12_20_standalone_starter_api_client, docs_plans_2026_12_20_standalone_starter_auth_provider, docs_plans_2026_12_20_standalone_starter_require_auth [INFERRED 0.85]
- **bun check gate before handback and merge** — agents_bun_check, _github_pull_request_template, docs_agents_recipes_fix_bug, docs_agents_recipes_review_pr [INFERRED 0.85]
- **Feature creation flow (feature → endpoint → component → promote)** — docs_agents_recipes_new_feature, docs_agents_recipes_new_endpoint, docs_agents_recipes_new_component, docs_agents_recipes_promote_shared_code, agents_layer_chain [INFERRED 0.85]
- **Mitigations against XSS use of the access token** — docs_specs_2026_12_20_standalone_starter_design_csp_nonce, docs_specs_2026_12_20_standalone_starter_design_direct_browser_api, docs_specs_2026_12_20_standalone_starter_design_refresh_cookie, docs_decisions_0003_token_en_memoire_et_csp, docs_decisions_0012_style_src_unsafe_inline, docs_decisions_0011_variante_cookie_api [INFERRED 0.85]

## Communities (33 total, 12 thin omitted)

### Community 0 - "Auth Session Plan"

Cohesion: 0.05
Nodes (56): Access token kept in memory only, Agent docs (AGENTS.md, recipes, ADRs, architecture.md), Browser api-client calling the external API with Bearer token, Architecture boundaries enforced by Oxlint rules, Upstream auth API adapter (loginUpstream, refreshUpstream, logoutUpstream), Auth feature (login form, logout button, use-login), auth_hint cookie (non-sensitive hint read by proxy), AuthProvider and useAuth (loading, authenticated, anonymous) (+48 more)

### Community 1 - "Architecture & ADRs"

Cohesion: 0.08
Nodes (31): Architecture overview (docs/architecture.md), Common layers (components, lib, hooks, models, server), Write flow: form to mutation to api-client to cache invalidation, ADR 0001 - Two starters (standalone and monorepo), ADR 0002 - Auth via Route Handlers, without tRPC, ADR 0003 - Access token in memory and strict CSP, ADR 0004 - Opaque refresh cookie, ADR 0005 - Token renewal coordinated by Web Locks (+23 more)

### Community 2 - "CSP, Config & i18n Pages"

Cohesion: 0.06
Nodes (23): Strict CSP with nonce; no third-party script without ADR, ADR-0012, nextConfig, securityHeaders, withNextIntl, next@^16.5, next, next-intl (+15 more)

### Community 3 - "UI Components & Errors"

Cohesion: 0.08
Nodes (15): class-variance-authority, radix-ui, react, LocaleError(), LocaleNotFound(), Button(), buttonVariants, Field() (+7 more)

### Community 4 - "API Client, Env & Query"

Cohesion: 0.09
Nodes (27): @t3-oss/env-nextjs@^0.13, zod@^4.6, @t3-oss/env-nextjs, @tanstack/react-query, zod, QueryProvider(), env, baseUrl (+19 more)

### Community 5 - "Agent Rules & Recipes"

Cohesion: 0.12
Nodes (22): PR template, bun check gate (run before handing back), Layer chain: components → hooks → api → models → schemas.ts, CHANGELOG, Keep a Changelog format with vX.Y.Z tags, Query keys prefixed by feature name so invalidation works by prefix, Recipe: add a translation, Recipe: fix a bug (+14 more)

### Community 6 - "CI Workflow"

Cohesion: 0.09
Nodes (22): env, runs-on, steps, concurrency, cancel-in-progress, group, NEXT_PUBLIC_API_URL, NEXT_PUBLIC_APP_URL (+14 more)

### Community 7 - "shadcn Config"

Cohesion: 0.09
Nodes (21): aliases, components, hooks, lib, ui, utils, iconLibrary, menuAccent (+13 more)

### Community 8 - "TypeScript Config"

Cohesion: 0.10
Nodes (20): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+12 more)

### Community 9 - "Runtime Dependencies"

Cohesion: 0.10
Nodes (20): dependencies, class-variance-authority@^0.7.1, date-fns@^4.4, @hookform/resolvers@^7.0.24, next-intl@^4.17, radix-ui@^1.9.1, react@^19.3, react-dom@^19.3 (+12 more)

### Community 10 - "Dev Dependencies"

Cohesion: 0.11
Nodes (19): devDependencies, babel-plugin-react-compiler@^1.0, @commitlint/cli@^21.3, @commitlint/config-conventional@^21.3, oxfmt@^0.83, oxlint@^1.98, tailwindcss@^4.3, @tanstack/react-query-devtools@^5.108 (+11 more)

### Community 11 - "Oxlint Boundary Rules"

Cohesion: 0.16
Nodes (14): config, escapeFeature(), FEATURE_DEPTHS, featureGlob(), featureOverrides, FORBIDDEN_PACKAGES, NO_FEATURE_ALIAS, NO_FEATURES (+6 more)

### Community 12 - "Package Scripts"

Cohesion: 0.14
Nodes (14): scripts, build, check, check:agents, dev, format, format:check, i18n:check (+6 more)

### Community 13 - "README API Model"

Cohesion: 0.15
Nodes (8): API client (src/lib/api-client.ts), Typed errors (ApiError, InvalidApiResponseError), Logger with secret redaction, next-starter (standalone), React Hook Form with Zod resolvers, shadcn/ui on Radix with Tailwind CSS 4, TanStack Query over fetch wrapper (api-client), Typed environment (src/env.ts)

### Community 14 - "Dependabot Config"

Cohesion: 0.17
Nodes (11): default-days, minor-and-patch, update-types, interval, updates, cooldown, directory, groups (+3 more)

### Community 15 - "Package Manifest"

Cohesion: 0.17
Nodes (11): @lingual/i18n-check@^0.9, engines, node, ignoreScripts, name, packageManager, private, trustedDependencies (+3 more)

### Community 16 - "Agent Doc Scripts"

Cohesion: 0.27
Nodes (6): BUN_BUILTINS, Doc, buildSharedIndex(), INDEX_PATH, SHARED_DIRS, sourceFiles()

### Community 17 - "cn Utility"

Cohesion: 0.33
Nodes (4): clsx@^2.1, tailwind-merge@^3.7, clsx, tailwind-merge

### Community 18 - "Icons & Toasts"

Cohesion: 0.40
Nodes (4): lucide-react@^1.94.0, sonner@^2.0.8, lucide-react, sonner

### Community 19 - "Formatter Config"

Cohesion: 0.50
Nodes (3): ignorePatterns, printWidth, $schema

### Community 21 - "README Tooling"

Cohesion: 0.67
Nodes (3): Docs written for AI agents and humans, bun check (pre-push verification), Git hooks (hk) and commitlint

## Ambiguous Edges - Review These

- `NEXT_PUBLIC env inlined at build time` → `Strict CSP with per-request nonce` [AMBIGUOUS]
  README.md · relation: conceptually_related_to
- `i18n with next-intl (fr source, en)` → `Feature-based architecture` [AMBIGUOUS]
  README.md · relation: conceptually_related_to

## Knowledge Gaps

- **21 isolated node(s):** `ADR-0012`, `Carte des fichiers`, `Task 15: Auth feature (login, logout)`, `Task 1: Scaffold`, `Task 2: Oxlint boundaries` (+16 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 188 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions

_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `UI Components & Errors` to `API Client, Env & Query`, `Runtime Dependencies`, `Package Manifest`?**
  _High betweenness centrality (0.045) - this node is a cross-community bridge._
- **What connects `ADR-0012`, `Carte des fichiers`, `Task 15: Auth feature (login, logout)` to the rest of the system?**
  _21 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Auth Session Plan` be split into smaller, more focused modules?**
  _Cohesion score 0.052464947987336044 - nodes in this community are weakly interconnected._
- **Why does `next-intl` connect `CSP, Config & i18n Pages` to `UI Components & Errors`, `Runtime Dependencies`, `Package Manifest`?**
  _High betweenness centrality (0.045) - this node is a cross-community bridge._
- **Should `Architecture & ADRs` be split into smaller, more focused modules?**
  _Cohesion score 0.0824829931972789 - nodes in this community are weakly interconnected._

### Low-confidence Hints

_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `NEXT_PUBLIC env inlined at build time` and `Strict CSP with per-request nonce`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
- **What is the exact relationship between `i18n with next-intl (fr source, en)` and `Feature-based architecture`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
