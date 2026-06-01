# 05. Dashboard GraphQL documents and hooks

## Spec Section

[0028 §API or Handler Changes](../../specs/0028-event-create-and-lifecycle.md),
[0028 §UI Notes](../../specs/0028-event-create-and-lifecycle.md).

## Goal

Add the dashboard GraphQL documents and hooks for create and lifecycle actions.

## Dependencies

- 03.

## Scope

- `apps/dashboard/src/graphql/mutations/create-event.ts` selects the created event `id`, `slug`, `status`, and `name`.
- Lifecycle documents for `archiveEvent`, `restoreEvent`, and `deleteEvent` if missing.
- `apps/dashboard/src/modules/events/api/use-create-event.ts` returns `{ error, fetching, mutate }`.
- `apps/dashboard/src/modules/events/api/use-event-lifecycle.ts` returns `{ archive, restore, remove, fetching, error }`.
- Hooks invalidate or refetch affected route/query data following existing dashboard patterns.
- Restore calls `restoreEvent`.

## Non-scope

- Page UI.
- Dashboard activate action.

## Acceptance Criteria

- Documents and hooks typecheck after codegen.
- Hook naming uses `createEvent`, not a parallel setup name.
