# 0006 — Query keys par fabrique de feature (D20 révoqué, D25)

**Contexte.** Les clés générées par tRPC (D20) disparaissent avec tRPC.

**Décision.** Une fabrique `<feature>Queries` dans `src/features/<f>/api/queries.ts`, construite
avec `queryOptions`. Clés `['<feature>', '<ressource>', params?]`, 1er segment = nom du dossier.
Invalidation par préfixe : `invalidateQueries({ queryKey: <feature>Queries.all() })`, ou par préfixe
littéral pour une autre feature, sans import.

**Conséquences.** Pas de librairie de fabrique de clés. Le couplage entre features passe par une
convention vérifiée en review, pas par le code.
