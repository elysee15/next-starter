# 0011 — Variante : cookie httpOnly lu par l'API (documentée, non codée)

**Contexte.** Le token en mémoire (0003) reste utilisable par un XSS pendant la session. Si l'API
accepte l'auth par cookie, aucun token n'a besoin d'atteindre le JS.

**Décision.** Non codée dans le starter. Un projet peut basculer si l'API :

- partage le domaine parent de l'app (cookie `Domain=.exemple.com`) ;
- accepte l'auth par cookie et se protège du CSRF (SameSite + jeton ou vérification d'Origin) ;
- répond en CORS avec `credentials` autorisés pour l'origine de l'app.

Changements : `credentials: "include"` dans `src/lib/api-client.ts`, plus d'en-tête Bearer ni de
token-store ; les routes d'auth posent le cookie d'accès.

**Conséquences.** Plus sûr et toujours sans relais, mais exige une API qu'on contrôle. Écrire un ADR
de projet en cas de bascule.
