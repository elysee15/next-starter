# next-starter (standalone)

Minimal Next.js 16 starter for an app that consumes an **external API**. Next only renders; the
browser calls the API directly.

What you get:

- Feature-based architecture, with boundaries enforced by Oxlint (not just documented)
- Strict CSP with a per-request nonce
- i18n (French source, English)
- Docs written for AI agents as well as humans

Auth and tests are not included: add them when a spec calls for it (`docs/specs/`, ADR 0013).

Working rules for humans and agents: [AGENTS.md](AGENTS.md). The reasoning behind them:
[docs/architecture.md](docs/architecture.md) and [docs/decisions/](docs/decisions/).

## Stack

| Area            | Choice                                                                                                                    |
| --------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Runtime         | Node 26, Bun 1.4 (package manager and script runner)                                                                      |
| Framework       | [Next.js 16](https://nextjs.org) (App Router, `output: "standalone"`), React 19 with the React Compiler                   |
| Language        | TypeScript 5.9, strict mode                                                                                               |
| Data fetching   | [TanStack Query 5](https://tanstack.com/query) on top of a small `fetch` wrapper (`src/lib/api-client.ts`), plus devtools |
| Validation      | [Zod 4](https://zod.dev) at every boundary: API responses, forms, env                                                     |
| Forms           | [React Hook Form](https://react-hook-form.com) + `@hookform/resolvers` (Zod)                                              |
| Env             | [`@t3-oss/env-nextjs`](https://env.t3.gg): typed env in `src/env.ts`, checked at build and server start                   |
| i18n            | [next-intl 4](https://next-intl.dev): locale routing, `messages/fr.json` (source) and `messages/en.json`                  |
| UI              | [shadcn/ui](https://ui.shadcn.com) (Radix primitives), [Tailwind CSS 4](https://tailwindcss.com), `tw-animate-css`        |
| UI helpers      | `class-variance-authority`, `clsx`, `tailwind-merge` (`cn()`), [lucide-react](https://lucide.dev) icons                   |
| Notifications   | [Sonner](https://sonner.emilkowal.ski) toasts                                                                             |
| Dates           | [date-fns 4](https://date-fns.org), wrapped in `src/lib/dates.ts`                                                         |
| Lint and format | [Oxlint](https://oxc.rs) (architecture boundaries included) and oxfmt                                                     |
| i18n check      | [`@lingual/i18n-check`](https://github.com/lingualdev/i18n-check): missing and unused keys                                |
| Git hooks       | [hk](https://hk.jdx.dev) (`hk.pkl`) and [commitlint](https://commitlint.js.org) with Conventional Commits                 |
| Deployment      | Multi-stage `Dockerfile` serving the standalone build                                                                     |

Built in, without extra libraries:

- **Security**: strict CSP with a per-request nonce (`src/proxy.ts`, `src/lib/csp.ts`) and security
  headers (`next.config.ts`).
- **Errors**: typed `ApiError` and `InvalidApiResponseError` (`src/lib/errors.ts`), error and
  not-found pages per locale.
- **Logging**: `src/lib/logger.ts` with secret redaction.

Changing the stack (adding or removing a dependency) requires an ADR in `docs/decisions/`.

## Project layout

```
src/app/[locale]/        pages, layouts, error / not-found / loading; (app)/ holds the app layout
src/features/<f>/        components/ hooks/ api/ models/ schemas.ts (one feature = one folder)
src/components/ui/       shadcn components (generated, do not edit by hand)
src/lib/                 api-client, errors, logger, dates, query-client, utils
src/i18n/                next-intl routing and request config
src/env.ts               typed environment variables
src/proxy.ts             CSP nonce + locale routing
messages/                translations (fr.json is the source)
docs/                    architecture, ADRs, specs, agent recipes and reference
scripts/                 agent docs check and shared code index
```

`src/features/` does not exist yet: create it with your first feature
([recipe](docs/agents/recipes/new-feature.md)).

## Getting started

Requirements: Node 26, Bun 1.4, and [hk](https://hk.jdx.dev) for git hooks (`brew install hk`).

```sh
bun install
cp .env.example .env.local
bun dev               # app on http://localhost:3000
```

Before pushing, run `bun check` (format, lint, types, i18n, agent docs).

## Docker

`NEXT_PUBLIC_*` values are inlined at build time, so you need one image per environment
([ADR 0010](docs/decisions/0010-e2e-et-hebergement.md)).

```sh
docker build -t next-starter \
  --build-arg NEXT_PUBLIC_APP_URL=https://app.example.com \
  --build-arg NEXT_PUBLIC_API_URL=https://api.example.com .
docker run --rm -p 3000:3000 next-starter
```

## External API requirements

The browser calls the API directly (`src/lib/api-client.ts`), without credentials. The API must
provide:

- **CORS**: `Access-Control-Allow-Origin: <app origin>` and
  `Access-Control-Allow-Headers: Content-Type`, **without** `Access-Control-Allow-Credentials`.
- **Rate limiting**: the app does none.

## Checking the boundaries by hand

Architecture rules are Oxlint errors. To see one fire, create two features and import one from the
other (`import … from "@/features/a/…"` inside `src/features/b/`), then run `bun lint`: it fails on
`no-restricted-imports`. The same kind of check covers `process.env`, `console.*`, impure models and
banned packages.

## Commands

See the list in [AGENTS.md](AGENTS.md#commands).
