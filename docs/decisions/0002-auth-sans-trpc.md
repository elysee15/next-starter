# 0002 — Auth par Route Handlers, sans tRPC (D4 révoqué, D21)

**Contexte.** La première version faisait de tRPC le BFF unique (D4). Avec une API externe, la
plupart des procédures n'étaient que des passe-plats : contrat écrit deux fois, couche de plus à
faire monter en charge.

**Décision.** Pas de tRPC. Trois Route Handlers (`/api/auth/login`, `/refresh`, `/logout`) validés
par Zod. Les requêtes métier partent du navigateur **directement** vers l'API externe. Auth.js et
Better Auth sont écartés (session serveur inutile, ou conçus pour posséder les utilisateurs).

**Conséquences.** Next ne voit que l'auth : pas de saut réseau en plus. Le navigateur détient un
access token (voir 0003). tRPC reste l'option du starter monorepo.
