# Recette : refactorer une feature

## Quand

Le code d'une feature marche mais est difficile à lire ou à faire évoluer.

## Fichiers

`src/features/<f>/**` uniquement. Hors de la feature : voir `docs/agents/recipes/promote-shared-code.md`.

## Étapes

1. Vérifier que la feature est couverte : `bun run test:coverage`. Ajouter les tests manquants **avant** de toucher au code.
2. Déplacer la logique vers la bonne couche :
   - calcul ou règle dans un composant ou un hook → models/ (pur, testé en unit) ;
   - `fetch` ou parse dans un hook → api/ ;
   - `useForm`/`useMutation` dans un composant → hook.
3. Un changement à la fois ; suite verte après chacun.
4. Garder la forme des query keys : les changer casse l'invalidation par préfixe des autres features.
5. Commit `refactor(<f>): …`, sans changement de comportement.

## Test à écrire

Aucun nouveau test de comportement si le comportement ne change pas ; déplacer les tests avec le code
(un model extrait reçoit son `*.test.ts`).

## Commande de vérification

`bun check` puis `bun run test:browser`.

## Pièges

- Pas de barrel index.ts pour « simplifier les imports ».
- Pas de couche services/ ou repository : api/ + Query suffisent.
- Ne pas renommer une clé i18n sans mettre à jour les deux fichiers de messages.
