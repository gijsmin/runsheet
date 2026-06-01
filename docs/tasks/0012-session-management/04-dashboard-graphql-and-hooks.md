# 04. Dashboard gql.tada documents and hooks

## Goal

Add handwritten gql.tada documents and hooks for the three new
operations.

## Dependencies

- Task 01.

## Scope

- Add `apps/dashboard/src/graphql/queries/my-active-sessions.ts`.
- Add `apps/dashboard/src/graphql/mutations/revoke-session.ts`.
- Add `apps/dashboard/src/graphql/mutations/revoke-all-other-sessions.ts`.
- Add hooks under `apps/dashboard/src/modules/account/api/`:
  - `use-my-active-sessions.ts`
  - `use-revoke-session.ts`
  - `use-revoke-all-other-sessions.ts`

## Non-scope

- UI — task 05.

## Implementation Notes

- Follow [operating-manual.md §9](../../dev/operating-manual.md).
- Run `pnpm codegen` after the SDL changes (already done in task 01).

## Likely Files / Modules

- The new files listed above.

## Acceptance Criteria

- The new documents typecheck.

## Test Expectations

- None in this task.

## Permission / Security Notes

- N/A.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 05 mounts the UI in the account dialog Sessions tab.
