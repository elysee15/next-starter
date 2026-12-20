# Recette : brancher un endpoint de l'API externe

## Quand

La feature doit lire ou écrire une ressource de l'API externe.

## Fichiers

- `src/features/<f>/schemas.ts` : schéma du DTO
- `src/features/<f>/models/<entité>.ts` : mapper DTO → domaine
- `src/features/<f>/api/queries.ts` (lecture) ou `src/features/<f>/api/mutations.ts` (écriture)
- `src/features/<f>/hooks/use-<action>.ts`
- Transport : `src/lib/api-client.ts` (ne pas modifier pour un endpoint)
- API mock pour le dev : `e2e/mock-api.ts`

## Étapes

1. Schéma : `export const invoiceDtoSchema = z.object({ … })`. Dates :
   `z.iso.datetime().transform(parseApiDate)` (`parseApiDate` de `src/lib/dates.ts`) ; le model reçoit un `Date`.
   Liste : passer `z.array(invoiceDtoSchema)` à `api.get`.
2. Mapper pur dans models/ : `toInvoice(dto)`.
3. Lecture, dans api/queries.ts :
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
4. Écriture, dans api/mutations.ts : `api.post|patch|delete(path, body, schema)`, corps typé par le schéma du formulaire.
5. Hook : `useQuery(invoiceQueries.detail(id))` ; mutation avec
   `onSuccess: () => queryClient.invalidateQueries({ queryKey: invoiceQueries.all() })`.
6. Ajouter la route au mock (`e2e/mock-api.ts`) pour développer sans backend : copier la branche
   `/me`, y compris son contrôle du Bearer (`accessTokens.has(bearer(req))`). GET n'exige aucun changement CORS.

## Test à écrire

- api/queries.test.ts : `vi.stubGlobal("fetch", …)` ; vérifier URL, en-tête `Authorization`, parse,
  et qu'une réponse mal formée lève `InvalidApiResponseError`.
- Hook en browser : succès, erreur, invalidation.

## Commande de vérification

`bun run test` puis `bun check`.

## Pièges

- Ne jamais appeler `fetch` directement depuis une feature : passer par `api` (Bearer, timeout, rejeu 401).
- Toujours un schéma : pas de `as Invoice`.
- Mutation : TanStack passe un 2e argument à `mutationFn` ; écrire `(input) => updateX(input)`.
- Erreurs : `errorMessageKey(error)` → clé `errors.*`, jamais `error.message` affiché.
