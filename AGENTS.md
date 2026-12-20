# AGENTS.md — next-starter (standalone)

Next.js 16 (App Router, React 19, strict TS) consuming an **external API**: Next only renders, the browser
calls the API directly. Auth, tests and related tooling are added on demand from the specs (`docs/specs/`).
Single source of agent instructions; the why: `docs/architecture.md`, `docs/decisions/`.

```
src/app/[locale]/        pages, layouts, error/not-found/loading ((app)/: app layout)
src/features/<f>/        components/ hooks/ api/ models/ schemas.ts — one feature = one folder
src/components/ui/       shadcn (generated, do not edit by hand)
src/lib/                 pure utilities, api-client, errors, logger, dates
src/env.ts  src/proxy.ts typed env; proxy = CSP nonce + i18n
messages/                fr.json (source), en.json
docs/agents/             recipes/ (how-to), reference/ (rules), shared-index.md (generated)
```

## Commands

- `bun install` deps + git hooks (hk) · `bun dev` port 3000 · `bun format` oxfmt
- `bun lint` / `bun run lint:fix` Oxlint, architecture boundaries included
- `bun typecheck` `next typegen` + `tsc --noEmit` · `bun run i18n:check` missing/unused keys
- `bun run map` regenerates `docs/agents/shared-index.md`
- `bun run check:agents` paths and scripts cited in these docs exist + index fresh
- **`bun check`** = all of the above; run before handing back. Also `bun run build` for a feature.

## Core rules (details on demand)

- One feature = one folder; a feature never imports another. Layers: components (render) → hooks (Query/forms)
  → api (one endpoint = one fn, Zod-validated) → models (pure) → schemas.ts. Full table and Oxlint rules:
  `docs/agents/reference/layers.md`. 2nd feature needs code → `docs/agents/recipes/promote-shared-code.md`.
- Naming, query keys, i18n, dates, forms, errors: `docs/agents/reference/conventions.md`. Read before writing code.
- Language: **English** for code, comments, commits, `docs/agents/`, `docs/plans/`; **French** for human docs
  (`docs/architecture.md`, `docs/decisions/`, `docs/specs/`) and replies to the user.

## Security

- No token in `localStorage`, `sessionStorage` or a JS-readable cookie. No `dangerouslySetInnerHTML`.
- Strict CSP with nonce (`src/proxy.ts`): no third-party script/component without an ADR + CSP update.
- Env: read `env` from `@/env.ts`; a new variable goes in `src/env.ts` and `.env.example`.
- Zod at every boundary: API responses (`api.get(path, schema)`), route bodies, forms.
- No token, password or secret in logs (via `src/lib/logger.ts`).

## Dependencies

Never add/remove one without an explicit human request **and** an ADR in `docs/decisions/`. Check what the project already provides.

## Recipes

Before writing a function, search `docs/agents/shared-index.md`: it may exist.

- new feature: `docs/agents/recipes/new-feature.md`
- component: `docs/agents/recipes/new-component.md`
- API endpoint: `docs/agents/recipes/new-endpoint.md`
- bug: `docs/agents/recipes/fix-bug.md`
- refactor: `docs/agents/recipes/refactor-feature.md`
- promote shared code: `docs/agents/recipes/promote-shared-code.md`
- translation: `docs/agents/recipes/add-translation.md`
- PR review: `docs/agents/recipes/review-pr.md`
- unslop design: `docs/agents/recipes/unslop-design.md`

## Definition of Done (feature)

Layers respected · API responses Zod-validated in api/, query keys per convention · accessible components (roles, labels) ·
fr + en messages, `bun run i18n:check` green · no dependency/third-party script without ADR · `bun check` green,
`bun run build` OK · `bun run map` rerun if code was promoted.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
