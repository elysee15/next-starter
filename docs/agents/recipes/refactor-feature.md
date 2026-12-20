# Recette : refactorer une feature

## Quand

Le code d'une feature marche mais est difficile à lire ou à faire évoluer.

## Fichiers

`src/features/<f>/**` uniquement. Hors de la feature : voir `docs/agents/recipes/promote-shared-code.md`.

## Étapes

1. Déplacer la logique vers la bonne couche :
   - calcul ou règle dans un composant ou un hook → models/ (pur) ;
   - `fetch` ou parse dans un hook → api/ ;
   - `useForm`/`useMutation` dans un composant → hook.
2. Un changement à la fois ; `bun check` vert après chacun.
3. Garder la forme des query keys : les changer casse l'invalidation par préfixe des autres features.
4. Commit `refactor(<f>): …`, sans changement de comportement.

## Commande de vérification

`bun check`.

## Pièges

- Pas de barrel index.ts pour « simplifier les imports ».
- Pas de couche services/ ou repository : api/ + Query suffisent.
- Ne pas renommer une clé i18n sans mettre à jour les deux fichiers de messages.
