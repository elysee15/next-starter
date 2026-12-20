# Recette : nouvelle feature

## Quand

Un nouveau domaine fonctionnel (ex. `invoices`) avec ses écrans et ses appels à l'API externe.

## Fichiers

- `src/features/<f>/schemas.ts` : DTO de l'API et formulaires (Zod)
- `src/features/<f>/models/<entité>.ts` : types de domaine, mappers `to<Entité>(dto)`, règles
- `src/features/<f>/api/queries.ts` ; `src/features/<f>/api/mutations.ts` seulement si la feature écrit
- `src/features/<f>/hooks/use-<action>.ts`
- `src/features/<f>/components/<nom>.tsx` (+ .stories.tsx, .browser.test.tsx)
- `src/app/[locale]/(app)/<route>/page.tsx` : la page qui monte la feature
- `messages/fr.json`, `messages/en.json` : namespace `<f>`
- Modèle complet à copier : `src/features/profile/`

## Étapes

1. Lire `docs/agents/shared-index.md` : ne pas réécrire ce qui existe.
2. schemas.ts : le schéma du DTO tel que l'API le renvoie, puis les schémas de formulaire.
3. models/ : le type de domaine et le mapper, en TDD (test d'abord). Aucun import React ni I/O.
4. api/ : une fonction par endpoint, réponse parsée par `api.get(path, schema)` puis mappée ;
   fabrique `<f>Queries` avec `all: () => ["<f>"] as const` (voir `docs/agents/recipes/new-endpoint.md`).
5. hooks/ : `useQuery(<f>Queries.x())`, `useForm` + `useMutation` ; invalider `<f>Queries.all()`.
6. components/ : affichage seul ; séparer `<Nom>` (branche le hook) et `<Nom>View` (props) pour la story.
7. Textes dans les deux fichiers de messages.
8. La page dans `src/app/[locale]/(app)/` : déjà protégée par `<RequireAuth>` du layout.

## Test à écrire

- `models/<entité>.test.ts` : mapper et règles (cas limites).
- api/queries.test.ts : `fetch` simulé par `vi.stubGlobal`, clés de query, erreur Zod.
- `hooks/use-<action>.browser.test.ts` dès que le hook a de la logique (formulaire, mutation, invalidation) :
  wrapper `QueryClientProvider`, api/ simulé par `vi.mock`. Un hook réduit à `useQuery(<f>Queries.x())` n'a pas de test propre.
- `components/<nom>.browser.test.tsx` : rôles, labels, interactions, dans `WithIntl` (`src/test/intl.tsx`,
  messages français réels : asserter sur le texte français).

## Commande de vérification

`bun check` puis `bun run test:browser`.

## Pièges

- Importer depuis une autre feature : erreur Oxlint. Composer dans la page, ou remonter le code
  (`docs/agents/recipes/promote-shared-code.md`).
- Le 1er segment de la query key = nom exact du dossier de feature.
- Pas d'index.ts de réexport.
- Les messages d'erreur Zod sont des clés i18n : les ajouter à la liste `--ignore` du script
  `i18n:check` dans `package.json`, sinon elles sont signalées inutilisées.
- Ne rien charger de protégé en RSC : le serveur n'a pas l'access token.
- Dates affichées : `formatDate(date, pattern, useLocale())` de `src/lib/dates.ts` (`useLocale()` est déjà typé).
- Pas de spec Playwright par feature : l'E2E reste un parcours unique (`docs/decisions/0010-e2e-et-hebergement.md`).
