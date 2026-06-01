# 15. Dashboard Tests

## Objective

Add dashboard coverage for account-dialog deep-link helpers, preference
state helpers, GraphQL documents, and compile-time integration.

## Dependencies

- Task 09.
- Task 10.
- Task 11.
- Task 12.

## Files Likely Touched

- `apps/dashboard/src/modules/account/lib/account-dialog-search.test.ts`
- `apps/dashboard/src/modules/account/lib/email-preferences-state.test.ts`
- `apps/dashboard/src/modules/account/api/*.ts`
- `apps/dashboard/graphql-env.d.ts`

## Steps

1. Add or update pure tests confirming `account=notifications` resolves
   as a valid account dialog tab.
2. Add helper tests for optimistic state if helpers were extracted:
   - row-level pending,
   - rollback on error,
   - full-catalog reconciliation,
   - mandatory rows excluded from payloads.
3. Run gql.tada checks for dashboard GraphQL documents.
4. Run dashboard typecheck.
5. Do not add React render tests unless repo conventions change; keep UI
   interaction checks in manual QA.

## Tests

Run:

- `pnpm --filter @runsheet/dashboard test`
- `pnpm --filter @runsheet/dashboard check:gql`
- `pnpm --filter @runsheet/dashboard typecheck`

## Acceptance Criteria

- Account deep-link helper behavior is covered where testable.
- Preference UI state helpers are covered if extracted.
- Dashboard GraphQL documents pass.
- Dashboard compiles after topbar and account tab changes.

## Non-Goals

- Backend API tests.
- Browser automation.
- Visual regression tests.
