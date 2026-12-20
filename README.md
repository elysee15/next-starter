# next-starter (standalone)

Socle Next.js 16 prêt pour la production, pour une app qui consomme une **API externe** :
architecture par feature vérifiée par Oxlint, auth déléguée sûre (token en mémoire, refresh en
cookie httpOnly, CSP avec nonce), i18n, tests Vitest + Playwright, docs pour agents IA.

Les règles de travail (humains et agents) sont dans [AGENTS.md](AGENTS.md).
Le pourquoi : [docs/architecture.md](docs/architecture.md) et [docs/decisions/](docs/decisions/).

## Démarrage

Prérequis : Node 26, Bun 1.4, [hk](https://hk.jdx.dev) (`brew install hk`) pour les hooks git.

```sh
bun install
cp .env.example .env.local
bun run mock:api      # API mock sur http://localhost:4010 (terminal 1)
bun dev               # app sur http://localhost:3000 (terminal 2)
```

Connexion avec le compte du mock : `demo@example.com` / `password`.

Avant de pousser : `bun check` (format, lint, types, i18n, docs agents, tests + couverture).
E2E : `bun run test:e2e` (`E2E_PORT=3100` si le port 3000 est occupé).

## Docker

Les valeurs `NEXT_PUBLIC_*` sont inlinées au build : une image par environnement
(`docs/decisions/0010-e2e-et-hebergement.md`).

```sh
docker build -t next-starter \
  --build-arg NEXT_PUBLIC_APP_URL=https://app.exemple.com \
  --build-arg NEXT_PUBLIC_API_URL=https://api.exemple.com .
docker run --rm -p 3000:3000 -e API_URL=https://api.exemple.com next-starter
```

## Prérequis côté API externe

Le navigateur appelle l'API directement ; seul l'auth passe par Next (`src/server/auth-api.ts`).

- **Contrat d'auth** : `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /me`
  (formes dans `src/server/auth-api.ts`). Si votre API diffère, suivre
  `docs/agents/recipes/adapt-auth-contract.md`.
- **CORS** : `Access-Control-Allow-Origin: <origine de l'app>`,
  `Access-Control-Allow-Headers: Authorization, Content-Type`, **sans** `credentials`.
- **Access token court** : 5 à 15 minutes recommandées (il vit en mémoire côté navigateur).
- **Rotation du refresh token** : idéalement, une fenêtre de grâce de quelques secondes sur l'ancien
  refresh token après rotation.
- **Rate limiting** : à la charge de l'API.

## Premier jour d'un projet

- **Adapter ou supprimer `src/features/profile/`.** C'est un exemple minimal de lecture/écriture
  (`GET /me`, `PATCH /me`). Ne le gardez pas comme code mort : supprimez le dossier, ses messages
  (`profile` dans `messages/*.json`) et son usage dans `src/app/[locale]/(app)/page.tsx`.
- Adapter `src/server/auth-api.ts` au contrat réel, puis `e2e/mock-api.ts`.
- Renseigner `.env.example` (et vos `.env.local`) avec les vraies URLs.

## Vérifier les frontières (test manuel)

Les règles d'architecture sont des erreurs Oxlint, pas de la prose. Pour le constater, ajoutez un
import inter-feature, par exemple dans `src/features/auth/components/login-form.tsx` :

```ts
import { useProfile } from "@/features/profile/hooks/use-profile";
```

puis lancez `bun lint` : la commande échoue sur `no-restricted-imports`. Retirez l'import.
La même vérification existe pour `process.env`, `console.*`, les models impurs et les paquets
interdits (voir `scripts/lint-rules.test.ts`).

## Commandes

Voir le tableau de [AGENTS.md](AGENTS.md#commandes). Attention : `bun run test` (Vitest), pas `bun test`.
