# Recipe: promote shared code

**Read first:** `docs/agents/reference/layers.md` · `docs/agents/reference/conventions.md`.

**When:** a **2nd** feature needs another feature's code and Oxlint rejects the import (`no-restricted-imports`
on `@/features/**` or a relative path leaving the feature). "It might be reused" is not a criterion.

**Files:** pure non-domain utility → `src/lib/` · domain (types, rules, mappers) → `src/models/<domain>/` ·
generic component → `src/components/` · generic hook → `src/hooks/<name>.ts`. Then `docs/agents/shared-index.md` (regenerated).

1. Don't work around the error (no copy, no `eslint-disable`, no roundabout path).
2. Pick the destination above. Code mixing domain and UI: split it first.
3. Move it; remove any dependency on the original feature.
4. Update both features' imports to `@/lib/…`, `@/models/…`, etc.
5. `bun run map` to regenerate the inventory, then commit it.

**Check:** `bun run map && bun check`.

**Pitfalls:**

- A hook calling a domain's API stays in its feature; only its generic part moves up.
- `src/models/<domain>/` stays pure (same rules as a feature's models/).
- Forgetting `bun run map` makes `bun run check:agents` fail in CI.
