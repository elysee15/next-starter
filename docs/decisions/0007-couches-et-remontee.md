# 0007 — Couches à plat et remontée du code (D17–D19)

**Contexte.** paynah a des hooks métier dans `hooks/` à la racine ; un dossier `shared/` devient vite
un fourre-tout.

**Décision.** Pas de `shared/` : couches communes à plat dans `src/`. `models/` de feature = métier
pur, vérifié par Oxlint. Le code naît dans sa feature ; il remonte quand une **2e** feature en a
besoin, signal donné par l'erreur Oxlint d'import inter-feature. Destinations : `src/lib/`,
`src/models/<domaine>/`, `src/components/`, `src/hooks/<nom>.ts`. Inventaire généré
`docs/agents/shared-index.md`, vérifié par `bun run check:agents`.

**Conséquences.** Pas d'API publique entre features. L'index est fondé sur une regex (pas un parseur
TS) : un export écrit autrement n'y figure pas.
