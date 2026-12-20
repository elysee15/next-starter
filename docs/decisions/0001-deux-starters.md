# 0001 — Deux starters (D1–D3)

**Contexte.** Les projets de référence mélangent apps simples et fullstack. Un Turborepo coûte cher
sans plusieurs apps qui partagent du code (life-app : 5 packages pour une app restée template).

**Décision.** Deux starters : ce standalone pour les apps simples, un monorepo séparé pour le
fullstack. Le standalone est construit en premier et n'a pas de backend propre : il consomme une
API externe.

**Conséquences.** Une config par outil, aucun build inter-package, contexte lisible en une passe.
Base de données, ORM et tRPC sont hors périmètre.
