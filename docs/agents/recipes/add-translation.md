# Recipe: add a translation

**Read first:** `docs/agents/reference/conventions.md` (i18n keys, namespaces).

**When:** user-visible text added or changed.
**Files:** `messages/fr.json` (source of truth), `messages/en.json`; locale routing `src/i18n/routing.ts`.

1. Add the key to `messages/fr.json` under the feature namespace (`<feature>.<group>.<key>`, camelCase,
   depth ≤ 3), then the same key to `messages/en.json`.
2. Use it: `const t = useTranslations("<feature>")` then `t("form.saved")`.
3. Zod error message: the full key as message (`{ error: "invoices.form.amountRequired" }`), rendered via
   `t(message)`; add the key to `--ignore` in the `i18n:check` script of `package.json`.
4. API error: `errors.<code>` or `errors.http.<status>` (`errors` namespace, already ignored by the unused check).

**Check:** `bun run i18n:check`.

**Pitfalls:**

- A key built at runtime is invisible to the check: prefer static keys.
- Codes, identifiers, URLs and brand names are not translated.
