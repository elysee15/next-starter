# 0003 — Access token en mémoire et CSP stricte (D5 révoqué, D22)

**Contexte.** Une session JWE chiffrée par `jose` (D5) n'a plus de sens sans BFF. paynah stockait
un JWT de façon persistante dans le navigateur.

**Décision.** L'access token vit en mémoire (`src/lib/auth/token-store.ts`), jamais dans
`localStorage`, `sessionStorage` ni un cookie lisible. CSP avec nonce par requête et
`'strict-dynamic'`, construite dans `src/proxy.ts`. Schéma « Token-Mediating Backend » de l'IETF.

**Conséquences.** Un XSS peut utiliser le token tant que la page est ouverte : d'où la CSP, la durée
de vie courte et le refresh inaccessible au JS. Chaque rechargement refait un refresh silencieux.
Toutes les pages sont dynamiques (le nonce l'impose). Tout script tiers exige un ADR.
