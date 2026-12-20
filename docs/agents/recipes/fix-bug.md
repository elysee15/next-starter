# Recette : corriger un bug

## Quand

Un comportement observé diffère du comportement attendu.

## Fichiers

Le module fautif et ses appelants.

## Étapes

1. Reproduire le bug et confirmer qu'il correspond au rapport.
2. Trouver la cause racine. Chercher tous les appelants de la fonction touchée avant de la modifier.
3. Corriger une fois, dans le code partagé si la cause y est. Ne pas masquer le symptôme dans l'appelant.
4. Vérifier que le comportement attendu est rétabli.

## Commande de vérification

`bun check`.

## Pièges

- Ne jamais logger de secret pour déboguer ; utiliser `src/lib/logger.ts` qui masque les secrets.
- Violation CSP dans la console : corriger la source (nonce, script tiers), jamais affaiblir la CSP sans ADR.
- Ne pas désactiver une règle Oxlint pour faire passer un correctif.
