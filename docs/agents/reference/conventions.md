# Reference: code conventions

- kebab-case files; components PascalCase named exports (`page`/`layout`: default export).
- Hooks `use-<action>.ts`; API functions verb + resource (`getMe`, `updateName`).
- Query keys `['<feature>', '<resource>', params?]` via a `<feature>Queries` factory in api/queries.ts
  (`profileQueries.all()` → `['profile']`). Invalidate by `['<feature>']` prefix, never importing the other feature.
- Zod schemas `<thing>Schema`, inferred type `<Thing>`. Constants `SCREAMING_SNAKE`.
- Visible text: next-intl only, camelCase keys, namespace = feature, in `messages/fr.json` + `messages/en.json`.
- Dates: `src/lib/dates.ts` (date-fns) only.
- Forms: react-hook-form + zodResolver, shadcn `Field` + `Controller`. Hook owns `useForm` + `useMutation`; component renders.
- Errors: `ApiError` → `errorMessageKey()` (`src/lib/errors.ts`) → `errors.*` key. Never the raw API message.
- Conventional Commits (`feat(profile): …`).
