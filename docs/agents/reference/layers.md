# Reference: layers and import rules

| Layer                               | Role                                       | May import                                                                     |
| ----------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------ |
| `features/<f>/components/`          | rendering only                             | its hooks/, `import type` from its models/, `@/components`, `@/lib`, `@/hooks` |
| `features/<f>/hooks/`               | wire Query/forms to models                 | its api/, models/, schemas.ts; `@/lib`, `@/hooks`                              |
| `features/<f>/api/`                 | one endpoint = one fn + `queryOptions`     | its models/, schemas.ts; `@/lib/api-client.ts`                                 |
| `features/<f>/models/`              | pure domain: types, rules, mappers         | schemas.ts (types), `@/models`, pure `@/lib`                                   |
| `features/<f>/schemas.ts`           | Zod: API DTOs, forms                       | `zod`, pure `@/lib`                                                            |
| `src/{components,lib,hooks,models}` | shared, no domain logic (but `src/models`) | never features/                                                                |
| `src/server` (create when needed)   | server-only                                | imported only by `src/app/api` and `src/proxy.ts`                              |

Oxlint errors (`oxlint.config.ts`):

- a feature never imports another feature; relative imports inside a feature, `@/` alias elsewhere;
- models/ is pure: no `react`, `next/*`, api-client, `../hooks`, `../components`, `../api`;
- `process.env` only in `src/env.ts`; `console.*` only in `src/lib/logger.ts`;
- forbidden: `axios`, `dayjs`, `moment`, `luxon`, `zod/v4`; no barrels (re-exporting index.ts).

**Where:** a page → `src/app/[locale]/(app)/`; everything else is born in its feature.
**Promoting:** when a **2nd** feature needs code, Oxlint rejects the cross-feature import. Don't work around
it: follow `docs/agents/recipes/promote-shared-code.md` (utility → `src/lib/`, domain → `src/models/<domain>/`,
UI → `src/components/`, hook → `src/hooks/<name>.ts`), then `bun run map`.

Enforced by `bun lint`; a violation is a lint error, not a style note.
