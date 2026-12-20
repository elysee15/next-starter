# Changelog

Format : [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/). Versions : tags `vX.Y.Z`.

## [Unreleased]

### Ajouté

- Scaffold Next.js 16 (App Router, React 19, TypeScript strict), Bun, Node 26.
- Qualité : Oxlint avec frontières d'architecture, oxfmt, hk, commitlint, CI.
- Fondations : env typé, en-têtes de sécurité, proxy (CSP avec nonce, i18n, redirections), erreurs,
  logger masquant les secrets, dates (date-fns), next-intl (fr, en).
- Données : client API (`fetch`, Bearer, Zod, rejeu 401), TanStack Query, API mock.
- Auth : routes login/refresh/logout, cookie de refresh httpOnly, token en mémoire, renouvellement
  coordonné (Web Locks), `AuthProvider`, `RequireAuth`, feature `auth`.
- UI : shadcn/ui, Storybook avec addon a11y, feature d'exemple `profile`.
- Tests : projets Vitest unit/browser/storybook, couverture 80 %, parcours E2E Playwright.
- Docs agents : `AGENTS.md`, 10 recettes, ADR, inventaire du code partagé et contrôle d'intégrité.
