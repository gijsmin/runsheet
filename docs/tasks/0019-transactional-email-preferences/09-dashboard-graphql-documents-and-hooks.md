# 09. Dashboard GraphQL Documents And Hooks

## Objective

Add dashboard GraphQL documents and hooks for reading and updating the
current user's email preferences.

## Dependencies

- Task 04.
- Task 07.

## Files Likely Touched

- `apps/dashboard/src/modules/account/api/use-email-preferences.ts` (new)
- `apps/dashboard/src/modules/account/api/use-update-email-preferences.ts` (new)
- `apps/dashboard/src/modules/account/lib/email-preferences-state.ts` (new, if useful)
- `apps/dashboard/src/modules/account/lib/email-preferences-state.test.ts` (new)
- `apps/dashboard/graphql-env.d.ts`

## Steps

1. Add gql.tada document for `myEmailPreferences`.
2. Add gql.tada document for `updateEmailPreferences`.
3. Add hooks using existing dashboard urql conventions.
4. Keep mutation payloads limited to configurable email types.
5. Add pure helper(s), if useful, for:
   - reconciling a returned full catalog,
   - restoring previous row state after an error,
   - deriving disabled/pending row state.
6. Do not render UI in this task.

## Tests

Run:

- `pnpm codegen`
- `pnpm --filter @runsheet/dashboard check:gql`
- `pnpm --filter @runsheet/dashboard test -- email-preferences`

Required helper cases if helpers are extracted:

- Returned full catalog replaces optimistic local state.
- Error rollback restores the previous row.
- Mandatory rows are excluded from mutation payloads.

## Acceptance Criteria

- Dashboard GraphQL documents pass gql.tada checks.
- Hooks expose enough state for task 11 without additional GraphQL
  re-planning.
- Generated dashboard GraphQL env is updated when required.

## Non-Goals

- Account tab navigation.
- Notifications tab UI.
- Backend GraphQL implementation.
