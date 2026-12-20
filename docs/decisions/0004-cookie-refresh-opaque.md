# 0004 — Cookie de refresh opaque (D23)

**Contexte.** Le refresh token est le secret de longue durée ; il doit rester hors de portée du JS
et n'être envoyé qu'aux routes d'auth.

**Décision.** Cookie `refresh_token` `httpOnly; Secure; SameSite=Strict; Path=/api/auth`, préfixe
`__Secure-` en production, valeur opaque transmise telle quelle à l'API (pas de `jose`). Un cookie
indicateur `auth_hint=1` (`Path=/`, aucune valeur sensible) sert aux redirections du proxy. Les
routes vérifient `Origin` et `Content-Type` (CSRF) et répondent `Cache-Control: no-store`.

**Conséquences.** Falsifier `auth_hint` ne donne qu'une coquille vide. Noms de cookies en constantes
dans `src/server/cookies.ts`. `auth_hint` n'est `Secure` qu'en production, pour le dev en http.
