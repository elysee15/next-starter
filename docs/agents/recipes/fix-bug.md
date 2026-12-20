# Recipe: fix a bug

**Read first:** `docs/agents/reference/layers.md` · `docs/agents/reference/conventions.md`.

**When:** observed behavior differs from expected. **Files:** the faulty module and its callers.

1. Reproduce; confirm it matches the report.
2. Find the root cause and every caller of the touched function before changing it.
3. Fix once, in shared code if the cause is there. Never mask the symptom in the caller.
4. Check the expected behavior is restored.

**Check:** `bun check`.

**Pitfalls:**

- CSP violation: fix the source (nonce, third-party script); never weaken the CSP without an ADR.
- Never disable an Oxlint rule to get a fix through.
