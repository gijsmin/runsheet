# 09. Dashboard GraphQL documents and hooks

## Goal

Add gql.tada documents and hooks for the two new mutations and the
restore read query per
[0015 §UI Notes](../../specs/0015-workspace-deactivation-and-deletion.md)
and the dashboard conventions in
[operating-manual.md §9](../../dev/operating-manual.md).

## Dependencies

- Task 04 (deactivate mutation SDL).
- Task 05 (restore mutation + restorable-workspace SDL).

## Scope

- Add gql.tada documents under `apps/dashboard/src/graphql/`:
  - `mutations/deactivate-workspace.ts`
  - `mutations/restore-workspace.ts`
  - `queries/restorable-workspace.ts`
- Add hooks under
  `apps/dashboard/src/modules/workspaces/settings/api/` (and/or a
  dedicated `apps/dashboard/src/modules/workspaces/closure/api/`
  directory if it reads cleaner — pick one and document the choice
  in the PR):
  - `use-deactivate-workspace.ts`
  - `use-restore-workspace.ts`
  - `use-restorable-workspace.ts`
- Each hook follows the existing dashboard patterns (e.g.
  `useMutation` / `useQuery` wrappers used in
  `apps/dashboard/src/modules/workspaces/...`). Hooks return:
  - Mutate function with the input type.
  - Loading / error state.
  - Mapped error codes per task 13's i18n keys; falling back to a
    generic destructive toast for unknown errors.
- Extend the existing workspace fragment with `deactivatedAt` and
  `deactivatedBy` (or expose them via the restore query
  payload only — decide based on what the bootstrap query needs).
  The bootstrap query needs at minimum a per-membership flag
  indicating whether the underlying workspace is deactivated, so the
  switcher (task 11) can partition.

## Non-scope

- Danger zone UI (task 10).
- Switcher UI (task 11).
- Restore surface UI (task 12).
- i18n strings (task 13).
- Tests (task 14).

## Implementation Notes

- Follow the gql.tada document style used by
  `apps/dashboard/src/graphql/mutations/leave-workspace.ts` (added
  by 0014) for the mutation document shape.
- The restore query is a one-shot read on the restore page; it
  does not need to be in the bootstrap. The bootstrap query
  exposes the deactivation flag per membership so the switcher
  partitions correctly without an extra round-trip.
- Hooks should not call backend authorization helpers; they read
  the dashboard's auth context only for the bootstrap-refetch
  trigger after a successful deactivation.

## Likely Files / Modules

- `apps/dashboard/src/graphql/mutations/deactivate-workspace.ts` (new)
- `apps/dashboard/src/graphql/mutations/restore-workspace.ts` (new)
- `apps/dashboard/src/graphql/queries/restorable-workspace.ts` (new)
- `apps/dashboard/src/graphql/fragments/workspace.ts` (extend with
  `deactivatedAt`)
- `apps/dashboard/src/graphql/queries/app-bootstrap.ts` (extend with
  the per-membership deactivation flag)
- `apps/dashboard/src/modules/workspaces/settings/api/use-deactivate-workspace.ts` (new)
- `apps/dashboard/src/modules/workspaces/settings/api/use-restore-workspace.ts` (new)
- `apps/dashboard/src/modules/workspaces/settings/api/use-restorable-workspace.ts` (new)

## Acceptance Criteria

- gql.tada documents type-check.
- Hooks compile against generated types and provide error mapping
  hooks for tasks 10–12.
- Bootstrap query exposes the deactivation flag per workspace
  membership.

## Test Expectations

- Pure-helper coverage of error mapping lives in task 14.

## Permission / Security Notes

- Frontend permission guards are convenience only.

## Activity Logging Notes

- N/A on the dashboard.

## Handoff Notes

- Tasks 10–12 consume these hooks.
