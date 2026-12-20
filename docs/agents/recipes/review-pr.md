# Recipe: review a PR

**When:** before approving a PR, human or agent.
**Files:** full branch diff (`git diff main...HEAD`), `AGENTS.md`, `docs/agents/reference/`, relevant ADRs in `docs/decisions/`.

1. CI green (`bun check`, build, Docker). Otherwise stop.
2. Every rule in `AGENTS.md` and `docs/agents/reference/`: layers, Zod on API responses, query keys + invalidation, security, dependency ADRs, i18n.
3. Boundaries: no `eslint-disable` / `oxlint-disable` added to pass a rule.
4. Agent docs updated if a cited path moved.

**Check:** `bun check` on the branch.

**Pitfalls:**

- Reviewing only the last commit: read the whole branch diff.
- Accepting "it's temporary" without a `shortcut:` comment saying when to remove it.
