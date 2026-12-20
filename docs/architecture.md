# Architecture

Résumé de la spec : `docs/specs/2026-12-20-standalone-starter-design.md` (§4). La spec fait foi.

## Principe

Next.js ne relaie pas le trafic métier. Il fait deux choses : le rendu (une coquille, sans données
protégées) et l'authentification (trois Route Handlers). Le navigateur appelle l'API externe
directement, avec un access token gardé **en mémoire**. Le refresh token reste dans un cookie
httpOnly limité aux routes d'auth.

## Couches

| Couche          | Emplacement                                                | Responsabilité                                                 |
| --------------- | ---------------------------------------------------------- | -------------------------------------------------------------- |
| Routes          | `src/app/`                                                 | pages, layouts, états d'erreur et de chargement, routes d'auth |
| Feature UI      | `src/features/<f>/components/`                             | rendu, aucune logique métier                                   |
| Feature hooks   | `src/features/<f>/hooks/`                                  | relient Query et formulaires aux models                        |
| Feature api     | `src/features/<f>/api/`                                    | une fonction par endpoint, fabriques `queryOptions`            |
| Feature models  | `src/features/<f>/models/`                                 | métier pur : types, règles, mappers                            |
| Feature schémas | `src/features/<f>/schemas.ts`                              | Zod : DTO et formulaires                                       |
| Commun          | `src/components/`, `src/lib/`, `src/hooks/`, `src/models/` | générique ; seul `src/models/` porte du métier partagé         |
| Serveur         | `src/server/`                                              | server-only : contrat d'auth amont, cookies, contrôle d'Origin |

Les règles d'import sont vérifiées par Oxlint (`oxlint.config.ts`). Une feature n'importe jamais
une autre feature ; le commun n'importe jamais une feature ; les models restent purs.

## Dépendances

```
app/ ─► features/<f>/components ─► hooks ─► api ─► lib/api-client ─► API externe
              │                      │        │          └─► lib/auth (token mémoire)
              └─► components/ui      └─► models ◄┘
app/api/auth/*/route.ts ─► server/auth-api ─► API externe
                        └─► server/cookies (refresh token httpOnly)
```

## Flux

**Page protégée.** `proxy.ts` pose le nonce et la CSP, gère la locale et redirige vers `/login` si le
cookie indicateur `auth_hint` manque. Le serveur rend la coquille. Au montage, `AuthProvider` appelle
`POST /api/auth/refresh` ; la route lit le cookie, renouvelle auprès de l'API (rotation) et renvoie
`{ accessToken, expiresAt, user }`. Le token est stocké en mémoire, puis les queries partent vers l'API.

**Écriture.** Formulaire (react-hook-form + Zod) → hook (`useMutation`) → `api-client` (Bearer) →
API. Succès : invalidation par préfixe de clé + toast. 401 : renouvellement puis un seul rejeu.
Autre erreur : `ApiError` → clé i18n → toast ou erreur de champ.

**Renouvellement.** Proactif 60 s avant expiration, réactif sur 401. Une promesse en vol par onglet,
`navigator.locks` entre onglets, logout diffusé par `BroadcastChannel("auth")`.

**Pourquoi rien de protégé en RSC.** Le serveur n'a que le refresh token ; s'en servir à chaque rendu
ferait tourner le token à chaque navigation et réintroduirait un relais.

## Décisions

Voir `docs/decisions/` : un ADR par sujet (contexte, décision, conséquences).
