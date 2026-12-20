# 0012 — `style-src 'unsafe-inline'` dans la CSP

**Contexte.** sonner, Radix et next-intl injectent des styles inline. sonner 2 n'accepte pas de nonce.

**Décision.** `style-src 'self' 'unsafe-inline'`, alors que `script-src` reste strict (nonce +
`'strict-dynamic'`).

**Conséquences.** L'injection de style (exfiltration par sélecteurs CSS, défiguration) reste
possible ; elle est bien moins grave que l'injection de script. À revoir si toutes les librairies
acceptent un nonce.
