# 13. Backend Tests

## Objective

Add backend unit and integration tests for the data model, catalog,
GraphQL API, enqueue enforcement, and unsubscribe route.

## Dependencies

- Task 03.
- Task 04.
- Task 05.
- Task 06.

## Files Likely Touched

- `apps/api/src/modules/email/preferences/*.test.ts`
- `apps/api/src/modules/email/outbox/*.test.ts`
- `apps/api/src/modules/email/routes/*.integration.test.ts`
- `apps/api/src/modules/email/resolvers.integration.test.ts`
- `apps/api/src/db/repositories/*.test.ts` if repository tests live
  near repositories.
- Existing workspace deactivation/email tests that assert enqueue
  behavior.

## Steps

1. Add parser/catalog tests if task 02 did not already cover every case.
2. Add repository/model tests:
   - missing row default enabled,
   - configurable false/true rows,
   - mandatory false row ignored,
   - upsert updates `updated_at`.
3. Add GraphQL tests:
   - unauthenticated query/mutation rejected,
   - query returns full active catalog,
   - mandatory entries always enabled,
   - duplicate mutation entries rejected,
   - unknown entries rejected,
   - mandatory mutation entries rejected,
   - valid configurable update returns refreshed catalog.
4. Add enqueue tests:
   - configurable without `recipientUserId` throws before render/insert,
   - disabled configurable send returns skipped,
   - skipped send creates no outbox row,
   - skipped send is not a delivery failure,
   - mandatory send ignores disabled stray row and enqueues.
5. Add unsubscribe route/token tests:
   - valid configurable token disables the type,
   - malformed token rejected generically,
   - unknown type rejected generically,
   - mandatory type rejected generically,
   - missing user rejected generically,
   - no raw token logging assertions where local test helpers support it.
6. Update existing tests that assumed `enqueueEmail` returned only
   `{ id, deduped }`.

## Tests

Run:

- `pnpm --filter @runsheet/api test`
- `pnpm --filter @runsheet/api test:integration`

Use narrower commands during development as needed.

## Acceptance Criteria

- Backend preference behavior is covered at unit and integration levels.
- New result union is reflected in tests.
- Mandatory/configurable boundary has regression coverage.
- Unsubscribe security-sensitive behavior is covered.

## Non-Goals

- Dashboard tests.
- Email package visual tests.
- Manual QA.
