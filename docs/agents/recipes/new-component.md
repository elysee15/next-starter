# Recette : nouveau composant

## Quand

Un élément d'interface. Métier → dans sa feature ; générique et sans métier → `src/components/`.

## Fichiers

- `src/features/<f>/components/<nom>.tsx` ou `src/components/<nom>.tsx`
- `<nom>.stories.tsx` et `<nom>.browser.test.tsx` à côté
- Primitives : `src/components/ui/` (shadcn) ; décorateur i18n des tests et stories : `src/test/intl.tsx`

## Étapes

1. Chercher dans `docs/agents/shared-index.md` et `src/components/ui/` : le composant existe peut-être.
2. Primitive shadcn manquante : la demander à l'humain (`bunx shadcn add <x>` modifie `src/components/ui/`).
3. Écrire le test browser d'abord (rôles et labels accessibles).
4. Le composant : export nommé PascalCase, props typées, aucun appel réseau, aucun calcul métier.
   S'il a besoin de données : un hook de la feature, et une vue `<Nom>View` pure pour la story.
5. Textes : `useTranslations("<namespace>")`, jamais de texte en dur.
6. Une story par état utile (chargement, erreur, rempli).

## Test à écrire

`<nom>.browser.test.tsx` avec `vitest-browser-react` : `render(<WithIntl><X /></WithIntl>)`,
assertions par rôle (`getByRole("button", { name })`), interaction clavier/souris.

## Commande de vérification

`bun run test:browser` puis `bun check`.

## Pièges

- L'addon a11y est en mode `error` : une story avec un défaut d'accessibilité fait échouer les tests.
- Ne pas éditer `src/components/ui/` à la main hors besoin réel : c'est du code généré.
- `"use client"` seulement si le composant a de l'état, des effets ou des handlers.
- Pas de `dangerouslySetInnerHTML`, pas de styles ou scripts tiers (CSP).
