# 0010 — E2E unique et hébergement neutre (D10, D16)

**Contexte.** Les suites E2E larges sont lentes et fragiles ; l'hébergement varie selon les projets.

**Décision.** Un seul parcours Playwright (login, page protégée, rechargement, logout, CSP, absence
de token lisible, logout multi-onglet) contre l'API mock `e2e/mock-api.ts`. `Dockerfile` multi-stage,
utilisateur non-root, `output: "standalone"`, construit en CI sans push. Vercel fonctionne sans config.

**Conséquences.** Les valeurs `NEXT_PUBLIC_*` sont inlinées au build (`--build-arg`) : **une image
par environnement**. Seul `API_URL` (et `LOG_LEVEL`) se règle au lancement du conteneur. Le reste est couvert par Vitest (unit, browser, storybook). Le déploiement et le
push d'image sont propres à chaque projet.
