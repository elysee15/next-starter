# Recette : corriger un bug

## Quand

Un comportement observé diffère du comportement attendu.

## Fichiers

Le module fautif et son test colocalisé (`*.test.ts` ou `*.browser.test.tsx`).

## Étapes

1. Reproduire : écrire un test qui échoue et montre le bug, au niveau le plus bas possible
   (un model avant un hook, un hook avant un composant, un composant avant l'E2E).
2. Le lancer et vérifier qu'il échoue pour la raison décrite dans le rapport.
3. Trouver la cause racine. Chercher tous les appelants de la fonction touchée avant de la modifier.
4. Corriger une fois, dans le code partagé si la cause y est. Ne pas masquer le symptôme dans l'appelant.
5. Relancer le test : vert. Relancer la suite complète.

## Test à écrire

Le test de reproduction, nommé d'après le comportement attendu (`"keeps the session after a reload"`),
pas d'après le ticket.

## Commande de vérification

`bun run test` puis `bun check` ; `bun run test:e2e` si le bug touche l'auth, le proxy ou la CSP.

## Pièges

- Un test qui passe avant le correctif ne reproduit pas le bug.
- Auth : ne jamais logger de token pour déboguer ; utiliser `src/lib/logger.ts` qui masque les secrets.
- Violation CSP dans la console : corriger la source (nonce, script tiers), jamais affaiblir la CSP sans ADR.
- Ne pas désactiver une règle Oxlint pour faire passer un correctif.
