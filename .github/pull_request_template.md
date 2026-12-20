## Quoi et pourquoi

<!-- Ce que change la PR, et pourquoi. Lien vers le ticket ou l'ADR. -->

## Definition of Done

- [ ] Couches respectées ; `bun lint` sans erreur (aucune règle désactivée).
- [ ] Réponses de l'API validées par Zod dans `api/` ; query keys `['<feature>', …]`.
- [ ] Tests : `models/` et `api/` (unit), hooks et composants (browser) ; couverture ≥ 80 %.
- [ ] Composant réutilisable : une story, sans violation a11y.
- [ ] Textes dans toutes les locales ; `bun run i18n:check` vert.
- [ ] Aucune nouvelle dépendance ni script tiers sans ADR.
- [ ] `bun check` vert ; `bun run build` OK.
- [ ] `bun run map` relancé si du code a été remonté.

## Test manuel

<!-- Étapes pour vérifier le changement à la main, si utile. -->
