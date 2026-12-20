# Architecture

Résumé de la spec : `docs/specs/2026-12-20-standalone-starter-design.md` (§4). La spec fait foi.
L'auth et les tests décrits par la spec ne sont pas encore en place : ils se configurent à la demande
(ADR 0013).

## Principe

Next.js ne relaie pas le trafic métier : il fait le rendu (une coquille). Le navigateur appelle
l'API externe directement.

## Couches

| Couche          | Emplacement                                                | Responsabilité                                         |
| --------------- | ---------------------------------------------------------- | ------------------------------------------------------ |
| Routes          | `src/app/`                                                 | pages, layouts, états d'erreur et de chargement        |
| Feature UI      | `src/features/<f>/components/`                             | rendu, aucune logique métier                           |
| Feature hooks   | `src/features/<f>/hooks/`                                  | relient Query et formulaires aux models                |
| Feature api     | `src/features/<f>/api/`                                    | une fonction par endpoint, fabriques `queryOptions`    |
| Feature models  | `src/features/<f>/models/`                                 | métier pur : types, règles, mappers                    |
| Feature schémas | `src/features/<f>/schemas.ts`                              | Zod : DTO et formulaires                               |
| Commun          | `src/components/`, `src/lib/`, `src/hooks/`, `src/models/` | générique ; seul `src/models/` porte du métier partagé |

Les règles d'import sont vérifiées par Oxlint (`oxlint.config.ts`). Une feature n'importe jamais
une autre feature ; le commun n'importe jamais une feature ; les models restent purs.

## Dépendances

```
app/ ─► features/<f>/components ─► hooks ─► api ─► lib/api-client ─► API externe
              │                      │        │
              └─► components/ui      └─► models ◄┘
```

## Flux

**Page.** `proxy.ts` pose le nonce et la CSP et gère la locale. Le serveur rend la coquille, puis les
queries partent du navigateur vers l'API.

**Écriture.** Formulaire (react-hook-form + Zod) → hook (`useMutation`) → `api-client` → API.
Succès : invalidation par préfixe de clé + toast. Erreur : `ApiError` → clé i18n → toast ou erreur
de champ.

## Décisions

Voir `docs/decisions/` : un ADR par sujet (contexte, décision, conséquences).
