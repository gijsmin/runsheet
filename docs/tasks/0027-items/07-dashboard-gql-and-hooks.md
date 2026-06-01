# 07. Dashboard gql documents + hooks

Status: **complete** — Item gql.tada documents, event query item loading, and
mutation hooks are in place.

## Spec Section

[0027 §UI Notes](../../specs/0027-items.md).

## Goal

Author gql.tada documents and urql hooks for the items UI surfaces.

## Dependencies

- 04 (SDL + regenerated `graphql-env.d.ts`).

## Scope

- `apps/dashboard/src/graphql/fragments/item.ts` — `ItemFieldsFragment`.
- `apps/dashboard/src/graphql/queries/item.ts` — `ItemByIdQuery` (rarely used; usually items come through `event.items`).
- `apps/dashboard/src/graphql/mutations/{create,update,archive,restore,reorder}-item.ts`.
- `apps/dashboard/src/modules/items/api/use-item-mutations.ts` (bundled hook for the drawer; can split if it grows past 150 lines).
- The event detail/list pages that need items must update their existing event
  query to spread `ItemFieldsFragment` via `event.items(filter:)`; default
  active list and archived filter states pass explicit variables.
- `ItemFieldsFragment` includes `quantityLimit` and selected
  `targetGuestlists { id name status }`; an empty `targetGuestlists` array is
  rendered as all non-deleted guestlists by Task 08.
- Create/update mutation documents include `quantityLimit` and `guestlistIds`
  variables per the SDL.

## Non-scope

- List/drawer components (Task 08).

## Implementation Notes

- Hooks-only consumers; components never import documents directly.
- Refetch policy: invalidate the parent event query after item mutations.

## Likely Files / Modules

- `apps/dashboard/src/graphql/{fragments,queries,mutations}/...`.
- `apps/dashboard/src/modules/items/api/...`.

## Acceptance Criteria

- [x] All documents type-check; `pnpm codegen:check` clean.
- [x] Each query/fragment reference passes `[FragmentName]` in second argument per gql.tada rules.

## Test Expectations

- None.

## Validation Performed

- [x] `pnpm codegen`
- [x] `pnpm exec biome check --write` on changed dashboard gql/hook files.
- [x] `pnpm --filter @runsheet/dashboard typecheck`
- [x] `pnpm codegen:check`

## Permission / Security Notes

- Backend enforces; hooks do not gate.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 08 imports `useItemMutations`.
