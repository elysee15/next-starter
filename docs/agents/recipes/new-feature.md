# Recipe: new feature

**Read first:** `docs/agents/reference/layers.md` · `docs/agents/reference/conventions.md`.

**When:** a new functional domain (e.g. `invoices`) with its screens and external API calls.

**Files:**

- `src/features/<f>/schemas.ts`: API DTOs and forms (Zod)
- `src/features/<f>/models/<entity>.ts`: domain types, `to<Entity>(dto)` mappers, rules
- `src/features/<f>/api/queries.ts`; `src/features/<f>/api/mutations.ts` only if the feature writes
- `src/features/<f>/hooks/use-<action>.ts`, `src/features/<f>/components/<name>.tsx`
- `src/app/[locale]/(app)/<route>/page.tsx`: page mounting the feature
- `messages/fr.json`, `messages/en.json`: `<f>` namespace

1. schemas.ts: DTO schema as the API returns it, then form schemas.
2. models/: domain type + mapper.
3. api/: one function per endpoint, parsed by `api.get(path, schema)` then mapped; `<f>Queries` factory
   with `all: () => ["<f>"] as const` (see `docs/agents/recipes/new-endpoint.md`).
4. hooks/: `useQuery(<f>Queries.x())`, `useForm` + `useMutation`; invalidate `<f>Queries.all()`.
5. components/: split `<Name>` (wires the hook) and `<Name>View` (props).

**Check:** `bun check`.

**Pitfalls:**

- Need another feature's UI: compose both in the page.
- 1st query key segment = exact feature folder name.
- Zod error messages are i18n keys: add them to `--ignore` of the `i18n:check` script in `package.json`, else reported unused.
- Displayed dates: `formatDate(date, pattern, useLocale())` from `src/lib/dates.ts` (`useLocale()` already typed).
