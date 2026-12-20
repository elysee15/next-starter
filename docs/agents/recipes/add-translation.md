# Recette : ajouter une traduction

## Quand

Un texte visible par l'utilisateur apparaît ou change.

## Fichiers

- `messages/fr.json` (source de vérité) et `messages/en.json`
- Routing des locales : `src/i18n/routing.ts`

## Étapes

1. Ajouter la clé dans `messages/fr.json` sous le namespace de la feature
   (`<feature>.<groupe>.<clé>`, camelCase, profondeur ≤ 3), puis la même clé dans `messages/en.json`.
2. L'utiliser : `const t = useTranslations("<feature>")` puis `t("form.saved")`.
3. Message d'erreur Zod : écrire la clé complète comme message (`{ error: "invoices.form.amountRequired" }`),
   l'afficher via `t(message)`, et ajouter la clé à `--ignore` dans le script `i18n:check` de `package.json`.
4. Erreur d'API : clé `errors.<code>` ou `errors.http.<status>` (namespace `errors`, déjà ignoré par le contrôle d'inutilisation).

## Commande de vérification

`bun run i18n:check`.

## Pièges

- Une clé construite dynamiquement (clé assemblée à l’exécution) est invisible pour le contrôle : préférer des clés statiques.
- Codes, identifiants, URLs, noms de marque ne se traduisent pas.
- Dates : `formatDate` de `src/lib/dates.ts`, pas le formatage de next-intl.
