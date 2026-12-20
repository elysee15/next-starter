# Recette : remonter du code partagé

## Quand

Une **2e** feature a besoin d'un code d'une autre feature : Oxlint refuse l'import
(`no-restricted-imports` sur `@/features/**` ou sur un chemin relatif qui sort de la feature).
« Ça pourrait resservir » n'est pas un critère.

## Fichiers

| Nature du code                  | Destination             |
| ------------------------------- | ----------------------- |
| utilitaire pur, non métier      | `src/lib/`              |
| métier (types, règles, mappers) | `src/models/<domaine>/` |
| composant générique             | `src/components/`       |
| hook générique                  | `src/hooks/<nom>.ts`    |

Puis `docs/agents/shared-index.md` (régénéré).

## Étapes

1. Ne pas contourner l'erreur (pas de copie, pas de `eslint-disable`, pas de chemin détourné).
2. Choisir la destination dans le tableau. Si le code mélange métier et UI, le scinder d'abord.
3. Déplacer le code **et son test**. Retirer toute dépendance à la feature d'origine
   (le code commun n'importe jamais features/).
4. Mettre à jour les imports des deux features vers `@/lib/…`, `@/models/…`, etc.
5. `bun run map` pour régénérer l'inventaire, puis le commiter.

## Test à écrire

Le test existant suit le code. S'il n'existait pas, l'écrire avant le déplacement.

## Commande de vérification

`bun run map && bun check`.

## Pièges

- `src/lib`, `src/components`, `src/hooks` ne contiennent **aucun** métier : un hook qui appelle
  l'API d'un domaine reste dans une feature, seul son morceau générique remonte.
- Un code de `src/models/<domaine>/` reste pur (mêmes règles que models/ de feature).
- Oublier `bun run map` fait échouer `bun run check:agents` en CI.
