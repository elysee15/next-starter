# Recette : écrire un test

## Quand

Toute nouvelle logique, tout bug corrigé, tout composant.

## Fichiers

| Cible                                         | Projet Vitest        | Fichier                                              |
| --------------------------------------------- | -------------------- | ---------------------------------------------------- |
| models, schémas, lib/, server/, routes d'auth | `unit` (node)        | `<fichier>.test.ts` colocalisé                       |
| hooks avec Query                              | `browser` (Chromium) | `<hook>.browser.test.ts`                             |
| composants                                    | `browser`            | `<composant>.browser.test.tsx`                       |
| stories                                       | `storybook`          | `<composant>.stories.tsx` (chaque story doit rendre) |
| parcours complet                              | Playwright           | `e2e/*.spec.ts`                                      |

Config : `vitest.config.ts`, `playwright.config.ts`. Exemples : `src/lib/api-client.test.ts`,
`src/features/profile/hooks/use-update-name.browser.test.ts`, `e2e/auth.spec.ts`.

## Étapes

1. Écrire le test, le lancer, **le voir échouer** pour la bonne raison.
2. Implémenter le minimum pour le faire passer.
3. Refactorer, tests toujours verts.

## Test à écrire

- Réseau : `vi.stubGlobal("fetch", vi.fn(…))` côté node ; `vi.mock("../api/queries")` côté hooks.
- Query : un `QueryClient` neuf par test (`makeQueryClient()` de `src/lib/query-client.ts`).
- Textes : envelopper dans `WithIntl` (`src/test/intl.tsx`), asserter sur les vrais textes français.
- Pas de MSW, pas de harnais maison.

## Commande de vérification

`bun run test` (unit), `bun run test:browser`, `bun run test:coverage` (seuil 80 %), `bun run test:e2e`.

## Pièges

- `bun test` lance le runner de Bun, pas Vitest : toujours `bun run test`.
- `TZ=UTC` dans le projet `unit` : ne pas dépendre du fuseau local.
- Après l'ajout d'un fichier de story, le premier run storybook à cache chaud peut échouer
  (« failed to find the runner ») : relancer.
- E2E : si le port 3000 est pris, `E2E_PORT=3100 bun run test:e2e`.
