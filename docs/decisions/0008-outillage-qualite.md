# 0008 — Outillage qualité (D6, D11)

**Contexte.** Il faut formater et linter les fichiers staged sans empiler les outils.

**Décision.** `hk` gère les hooks git et les fichiers staged (pas de `lint-staged`, pas de husky) :
oxfmt + Oxlint en pre-commit, commitlint en commit-msg, typecheck + tests unit en pre-push (tests retirés : voir 0013).
Formatage par oxfmt (repli : Prettier). Lint par Oxlint, frontières incluses.

**Conséquences.** Rien n'est exécuté deux fois. hk est un binaire système : sans lui, `bun install`
avertit et les hooks ne sont pas posés. Les overrides Oxlint remplacent les options de règle : les
groupes de fichiers doivent rester disjoints (`scripts/lint-rules.test.ts`).
