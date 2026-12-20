# Recipe: new component

**Read first:** `docs/agents/reference/layers.md` · `docs/agents/reference/conventions.md`.

**When:** a UI element. Domain-specific → its feature; generic, domain-free → `src/components/`.
**Files:** `src/features/<f>/components/<name>.tsx` or `src/components/<name>.tsx`; primitives in `src/components/ui/` (shadcn).

1. Search `docs/agents/shared-index.md` and `src/components/ui/`: it may exist.
2. Missing shadcn primitive: ask the human (`bunx shadcn add <x>` modifies `src/components/ui/`).
3. Typed props, no network call. Needs data: a feature hook + a pure `<Name>View`.

**Check:** `bun check`.

**Pitfalls:**

- `"use client"` only with state, effects or handlers.
