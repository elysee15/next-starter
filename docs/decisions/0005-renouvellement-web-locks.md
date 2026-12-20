# 0005 — Renouvellement coordonné par Web Locks (D15, D24)

**Contexte.** Le refresh token tourne à chaque usage (hypothèse pire cas). Deux onglets qui
renouvellent en même temps se volent le token. Un verrou serveur (Redis) serait une infrastructure
de plus.

**Décision.** Coordination dans le navigateur : une seule promesse de refresh en vol par onglet,
`navigator.locks.request("auth-refresh", …)` entre onglets. Refresh proactif à `expiresAt − 60 s`,
réactif sur 401 avec un seul rejeu. Logout diffusé par `BroadcastChannel("auth")`.

**Conséquences.** Aucun état serveur. Sans `navigator.locks` (navigateurs très anciens), seule la
promesse par onglet protège (commentaire `shortcut:` dans le code). Une fenêtre de grâce sur l'ancien
refresh token côté API reste recommandée.
