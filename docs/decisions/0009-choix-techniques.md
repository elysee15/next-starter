# 0009 — Choix techniques (D7, D8, D9, D12, D13, D14)

**Contexte.** Un seul mécanisme par sujet ; les projets de référence en avaient plusieurs.

**Décision.**

- TypeScript 5.9 (pas 7.x, trop récent pour l'écosystème) — D7.
- Formulaires : react-hook-form + zodResolver — D8.
- Pas de NativeWind (pas de mobile ici) — D9.
- HTTP : `fetch` natif, pas d'axios — D12.
- Logger maison de moins de 40 lignes (JSON + masquage des secrets), pas de pino — D13.
- Next tourne sous Node LTS 26 ; Bun sert de gestionnaire de paquets et de lanceur de scripts — D14.

**Conséquences.** Moins de dépendances ; Oxlint interdit les alternatives (axios, dayjs, moment…).
`bun run test` lance Vitest ; `bun test` (runner Bun) n'est pas utilisé.
