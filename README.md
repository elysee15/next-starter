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
