# Recipe: refactor a feature

**Read first:** `docs/agents/reference/layers.md` · `docs/agents/reference/conventions.md`.

**When:** feature code works but is hard to read or evolve.
**Files:** `src/features/<f>/**` only. Outside it: `docs/agents/recipes/promote-shared-code.md`.

1. Move logic to the right layer: computation/rule in a component or hook → models/ (pure); `fetch` or
   parsing in a hook → api/; `useForm`/`useMutation` in a component → hook.
2. One change at a time; `bun check` green after each.
3. Keep the query key shape: changing it breaks other features' prefix invalidation.
4. Commit `refactor(<f>): …`, no behavior change.

**Check:** `bun check`.

**Pitfalls:**

- No services/ or repository layer: api/ + Query suffice.
