# next-starter (standalone)

Socle Next.js 16 minimal pour une app qui consomme une **API externe** : architecture par feature
vérifiée par Oxlint, CSP avec nonce, i18n, docs pour agents IA. Auth et tests se configurent à la
demande d'après les specs (`docs/specs/`, ADR 0013).

Les règles de travail (humains et agents) sont dans [AGENTS.md](AGENTS.md).
Le pourquoi : [docs/architecture.md](docs/architecture.md) et [docs/decisions/](docs/decisions/).

## Démarrage

Prérequis : Node 26, Bun 1.4, [hk](https://hk.jdx.dev) (`brew install hk`) pour les hooks git.

```sh
bun install
cp .env.example .env.local
bun dev               # app sur http://localhost:3000
```

Avant de pousser : `bun check` (format, lint, types, i18n, docs agents).

## Docker

Les valeurs `NEXT_PUBLIC_*` sont inlinées au build : une image par environnement
(`docs/decisions/0010-e2e-et-hebergement.md`).

```sh
docker build -t next-starter \
  --build-arg NEXT_PUBLIC_APP_URL=https://app.exemple.com \
  --build-arg NEXT_PUBLIC_API_URL=https://api.exemple.com .
docker run --rm -p 3000:3000 next-starter
```

## Prérequis côté API externe

Le navigateur appelle l'API directement (`src/lib/api-client.ts`).

- **CORS** : `Access-Control-Allow-Origin: <origine de l'app>`,
  `Access-Control-Allow-Headers: Content-Type`, **sans** `credentials`.
- **Rate limiting** : à la charge de l'API.

## Vérifier les frontières (test manuel)

Les règles d'architecture sont des erreurs Oxlint, pas de la prose. Pour le constater, créez deux
features et importez l'une depuis l'autre (`import … from "@/features/a/…"` dans `src/features/b/`),
puis lancez `bun lint` : la commande échoue sur `no-restricted-imports`. La même vérification existe
pour `process.env`, `console.*`, les models impurs et les paquets interdits.

## Commandes

Voir le tableau de [AGENTS.md](AGENTS.md#commandes).
