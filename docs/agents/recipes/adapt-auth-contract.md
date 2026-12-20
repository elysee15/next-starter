# Recette : adapter le contrat d'auth

## Quand

Au premier jour d'un projet : l'API d'auth réelle diffère du contrat de référence
(`POST /auth/login`, `/auth/refresh`, `/auth/logout`, `GET /me`).

## Fichiers

- `src/server/auth-api.ts` : **le** fichier à adapter (appels et schéma de réponse amont)
- `src/server/auth-api.test.ts`
- `src/lib/auth/session-schema.ts` : forme envoyée au navigateur (`ClientSession`) — à garder stable
- `e2e/mock-api.ts` : aligner le mock sur la vraie API
- `.env.example` : `API_URL`, `NEXT_PUBLIC_API_URL`

## Étapes

1. Écrire dans `src/server/auth-api.test.ts` la réponse réelle de l'API (copiée de sa doc) et le résultat attendu ; le voir échouer.
2. Adapter `upstreamSessionSchema` et les chemins de `loginUpstream`, `refreshUpstream`, `logoutUpstream`.
   Si l'API renvoie une date d'expiration au lieu d'une durée, convertir dans `toClientSession`.
3. Ne pas changer la sortie : `{ accessToken, expiresAt, user }` est consommée par `src/lib/auth/`.
4. Si l'utilisateur a d'autres champs, étendre `authUserSchema` dans `src/lib/auth/session-schema.ts`.
5. Aligner `e2e/mock-api.ts`, puis lancer l'E2E.
6. Vérifier les prérequis côté API (README) : CORS sans `credentials`, token court, grâce sur la rotation.

## Test à écrire

Cas succès, réponse mal formée (`InvalidApiResponseError`), statut 401 et réseau coupé (`UpstreamAuthError`).

## Commande de vérification

`bun run test` puis `bun run test:e2e`.

## Pièges

- Supposer que le refresh token tourne à chaque appel : le cookie est toujours réécrit.
- Le login renvoie une erreur générique au navigateur : ne pas propager le message de l'API (énumération de comptes).
- Aucun token dans les logs, même en debug.
- L'API doit accepter `Authorization: Bearer` en CORS ; sinon, voir `docs/decisions/0011-variante-cookie-api.md`.
