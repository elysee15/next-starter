# 0013 — Socle minimal : auth, démos et tests configurés à la demande

**Contexte.** Le socle livrait une auth complète (Route Handlers, token en mémoire, refresh en
cookie), deux features de démonstration (`auth`, `profile`), Vitest, Playwright et Storybook. Chaque
projet adapte ces briques à son contrat ; les garder par défaut produit du code à supprimer ou à
réécrire.

**Décision.** Retirer l'auth (routes `api/auth`, `src/server`, `src/lib/auth`, redirections du
proxy), les features de démo, tous les tests, Vitest, Playwright, Storybook et l'API mock. Dépendances
retirées : `vitest`, `@vitest/*`, `vitest-browser-react`, `vite`, `playwright`, `@playwright/test`,
`storybook`, `@storybook/*`. Le layout `(app)` devient un simple en-tête + contenu. Le proxy garde la
CSP avec nonce et l'i18n. Ces briques se reconfigurent à la demande d'après les specs
(`docs/specs/`, `docs/plans/`).

**Conséquences.** Remplace les ADR 0002 à 0005, 0010 (partie E2E) et 0011, ainsi que la partie tests
de 0008 : ils restent comme historique et référence pour la réintroduction. `bun check` ne lance plus
de tests ; le hook pre-push ne fait plus que le typecheck. Réintroduire tests ou auth demande un
nouvel ADR.

Sans Route Handler, le `validator.ts` généré par Next importe des types inutilisés : `noUnusedLocals`
et `noUnusedParameters` sont retirés de `tsconfig.json`, Oxlint (`no-unused-vars`) couvre la règle.
