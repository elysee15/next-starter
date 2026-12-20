# Recette : nouveau composant

## Quand

Un élément d'interface. Métier → dans sa feature ; générique et sans métier → `src/components/`.

## Fichiers

- `src/features/<f>/components/<nom>.tsx` ou `src/components/<nom>.tsx`
- Primitives : `src/components/ui/` (shadcn)

## Étapes

1. Chercher dans `docs/agents/shared-index.md` et `src/components/ui/` : le composant existe peut-être.
2. Primitive shadcn manquante : la demander à l'humain (`bunx shadcn add <x>` modifie `src/components/ui/`).
3. Le composant : export nommé PascalCase, props typées, aucun appel réseau, aucun calcul métier.
   S'il a besoin de données : un hook de la feature, et une vue `<Nom>View` pure.
4. Textes : `useTranslations("<namespace>")`, jamais de texte en dur.
5. Accessibilité : rôles et labels accessibles.

## Commande de vérification

`bun check`.

## Pièges

- Ne pas éditer `src/components/ui/` à la main hors besoin réel : c'est du code généré.
- `"use client"` seulement si le composant a de l'état, des effets ou des handlers.
- Pas de `dangerouslySetInnerHTML`, pas de styles ou scripts tiers (CSP).
