# 07. Dashboard gql documents + hooks

## Spec Section

[0026 §API or Handler Changes](../../specs/0026-guestlists-and-custom-fields.md),
§UI Notes.

## Goal

Author gql.tada documents and the urql hooks that the guestlists UI surfaces consume.

## Dependencies

- 04 (SDL committed; `graphql-env.d.ts` regenerated).

## Scope

- `apps/dashboard/src/graphql/fragments/guestlist.ts` — `GuestlistFieldsFragment` with the fields the list and drawer need.
- `apps/dashboard/src/graphql/fragments/custom-field.ts` — `CustomFieldFieldsFragment`.
- `apps/dashboard/src/graphql/queries/guestlists.ts` — `GuestlistsByEventQuery` (with fragments).
- `apps/dashboard/src/graphql/queries/guestlist.ts` — `GuestlistByIdQuery`.
- `apps/dashboard/src/graphql/mutations/{create,update,archive,restore,reorder}-guestlist.ts`.
- `apps/dashboard/src/graphql/mutations/{create,update,archive,restore,reorder}-custom-field.ts`.
- `apps/dashboard/src/modules/guestlists/api/use-guestlists.ts` — query hook.
- `apps/dashboard/src/modules/guestlists/api/use-guestlist.ts` — query hook.
- `apps/dashboard/src/modules/guestlists/api/use-guestlist-mutations.ts` — bundle the lifecycle/CRUD hooks (or split per-mutation).
- `apps/dashboard/src/modules/guestlists/api/use-custom-field-mutations.ts`.
- Reuse the existing billing plan/usage hook or route-level read model that
  exposes `guestlistsPerEvent`; do not add a separate guestlist
  create-capability query in this spec.
- Each query that references a fragment must pass it in the second argument array (gql.tada constraint per operating manual §9).

## Non-scope

- List/drawer/editor components (Tasks 08–09).

## Implementation Notes

- Hooks are the only files that import operation constants from `@/graphql/...`.
- Components import hooks only; never raw documents.
- Refetch policy: invalidate `GuestlistsByEventQuery` after each mutation per existing dashboard patterns.
- Guestlist create affordance is computed by Task 08 from `guestlists.length`
  over active rows plus the billing limit, with mutation errors as the
  authoritative fallback.

## Likely Files / Modules

- `apps/dashboard/src/graphql/{fragments,queries,mutations}/...`.
- `apps/dashboard/src/modules/guestlists/api/...`.

## Acceptance Criteria

- All documents type-check via `gql.tada check` (run inside `pnpm typecheck`).
- Each query referencing a fragment passes it in the second argument array.
- `pnpm codegen:check` clean.

## Test Expectations

- No dedicated tests; correctness verified by gql.tada type-check + Task 08/09 integration in components.

## Permission / Security Notes

- Hooks do not include any permission decisions; backend enforces.

## Activity Logging Notes

- N/A (dashboard).

## Handoff Notes

- Task 08 imports `useGuestlists`, `useGuestlistMutations`.
- Task 09 imports custom-field mutation hooks.
