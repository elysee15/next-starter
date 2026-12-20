# Recette : relire une PR

## Quand

Avant de valider une PR, humaine ou d'agent.

## Fichiers

Le diff complet de la branche (`git diff main...HEAD`), `AGENTS.md`, les ADR concernés dans `docs/decisions/`.

## Étapes

1. CI verte (`bun check`, build, E2E, Docker). Sinon, s'arrêter là.
2. Couches : la logique est-elle dans models/, les appels dans api/, les composants sans calcul ?
3. Frontières : aucun `eslint-disable` ou `oxlint-disable` ajouté pour passer une règle.
4. Données : chaque réponse d'API passe par un schéma Zod ; query keys `['<feature>', …]` ; invalidation correcte.
5. Sécurité : pas de token persisté, pas de `dangerouslySetInnerHTML`, pas de script tiers, pas de secret logué,
   `callbackUrl` toujours filtré par `safeCallbackUrl`.
6. Dépendances : toute nouvelle entrée de `package.json` a un ADR.
7. Tests : un test par comportement ajouté ; un bug corrigé a son test de reproduction.
8. i18n : textes dans les deux locales ; docs agents à jour si un chemin cité a bougé.

## Test à écrire

Aucun ; demander les tests manquants plutôt que de les écrire dans la review.

## Commande de vérification

`bun check` sur la branche, `bun run test:e2e` si l'auth, le proxy ou la CSP changent.

## Pièges

- Relire seulement le dernier commit : lire tout le diff de la branche.
- Accepter « c'est temporaire » sans commentaire `shortcut:` qui dit quand l'enlever.
- Laisser passer une copie de code entre features au lieu d'une remontée (`docs/agents/recipes/promote-shared-code.md`).
