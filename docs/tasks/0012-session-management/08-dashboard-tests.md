# 08. Dashboard tests for session management

## Goal

Cover the pure helpers introduced by tasks 02 and 05 with Vitest unit
tests.

## Dependencies

- Tasks 02, 05.

## Scope

- `apps/dashboard/src/modules/account/lib/format-device-label.test.ts`
  — returns the documented labels for common UA strings and falls back
  to "Unknown device".
- `apps/dashboard/src/modules/account/lib/format-session-row.test.ts`
  — composes the documented subtext from full IP + creation date.
- `apps/dashboard/src/modules/account/lib/session-error-map.test.ts`
  — each documented error code maps to a documented i18n key.

## Non-scope

- Backend tests — task 07.
- JSX rendering / accessibility audits — manual.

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

- Closes the 0012 task batch.
