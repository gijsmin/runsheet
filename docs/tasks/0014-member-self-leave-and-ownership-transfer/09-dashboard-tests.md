# 09. Dashboard tests

## Goal

Cover the pure helpers introduced by tasks 05 + 06 with Vitest unit
tests.

## Dependencies

- Tasks 05, 06.

## Scope

- `apps/dashboard/src/modules/workspaces/members/lib/leave-decision.test.ts`
  — given memberships count + caller's Owner status, returns
  `{ enabled: boolean, reason?: string }`.
- `apps/dashboard/src/modules/workspaces/members/lib/transfer-payload.test.ts`
  — produces the mutation payload from UI selections; rejects
  invalid selections (Owner role, deleted role, event-scope role).
- `apps/dashboard/src/modules/workspaces/members/lib/leave-error-map.test.ts`
  — `LAST_OWNER_PROTECTED` maps to the documented helper-copy key;
  other codes fall back appropriately.
- `apps/dashboard/src/modules/workspaces/members/lib/transfer-error-map.test.ts`
  — `OWNER_TARGET_PROTECTED`, `INVALID_INPUT`, `NOT_FOUND` map to
  documented keys.

## Non-scope

- JSX rendering / accessibility — manual.

## Implementation Notes

- `*.test.ts` only.

## Likely Files / Modules

- The `*.test.ts` files listed above.

## Acceptance Criteria

- Every documented test case passes.

## Test Expectations

- Pure helpers only.

## Permission / Security Notes

- N/A.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Closes the 0014 task batch.
