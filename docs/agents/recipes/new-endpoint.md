# Recipe: wire an external API endpoint

**Read first:** `docs/agents/reference/layers.md` · `docs/agents/reference/conventions.md`.

**When:** the feature reads or writes an external API resource.
**Files:** `src/features/<f>/schemas.ts` (DTO schema) · `src/features/<f>/models/<entity>.ts` (DTO → domain mapper) ·
`src/features/<f>/api/queries.ts` (read) or `src/features/<f>/api/mutations.ts` (write) · `src/features/<f>/hooks/use-<action>.ts`.
Transport `src/lib/api-client.ts`: do not modify for an endpoint.

1. Schema: `export const invoiceDtoSchema = z.object({ … })`. Dates: `z.iso.datetime().transform(parseApiDate)`
   (`parseApiDate` from `src/lib/dates.ts`), so the model gets a `Date`. List: pass `z.array(invoiceDtoSchema)` to `api.get`.
2. Pure mapper in models/: `toInvoice(dto)`.
3. Read, in api/queries.ts:
   ```ts
   export const getInvoice = async (id: string) =>
     toInvoice(await api.get(`/invoices/${id}`, invoiceDtoSchema));
   export const invoiceQueries = {
     all: () => ["invoices"] as const,
     detail: (id: string) =>
       queryOptions({
         queryKey: [...invoiceQueries.all(), "detail", id] as const,
         queryFn: () => getInvoice(id),
       }),
   };
   ```
4. Write, in api/mutations.ts: `api.post|patch|delete(path, body, schema)`, body typed by the form schema.
5. Hook: `useQuery(invoiceQueries.detail(id))`; mutation with
   `onSuccess: () => queryClient.invalidateQueries({ queryKey: invoiceQueries.all() })`.

**Check:** `bun check`.

**Pitfalls:**

- Never `fetch` directly from a feature: use `api` (timeout, Zod parse, normalized errors).
- TanStack passes a 2nd argument to `mutationFn`: write `(input) => updateX(input)`.
