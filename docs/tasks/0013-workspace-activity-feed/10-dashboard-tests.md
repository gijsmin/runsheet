# 10. Dashboard tests for the activity feed

## Goal

Cover the pure helpers introduced by tasks 05 and 06 with Vitest unit
tests.

## Dependencies

- Tasks 05, 06.

## Scope

- `apps/dashboard/src/modules/workspaces/activity/lib/serialize-filters.test.ts`
  — `serializeActivityFilters` and `parseActivityFilters` round-trip
  the full filter input shape; missing fields drop cleanly.
- `apps/dashboard/src/modules/workspaces/activity/lib/group-activity.test.ts`
  (already exists after task 05 migration) — sanity-check the
  promoted helper at the new location.
- `apps/dashboard/src/modules/workspaces/activity/lib/activity-error-map.test.ts`
  — `FORBIDDEN` redirect/toast trigger maps to the documented
  i18n key.

## Non-scope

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

- Closes the 0013 task batch.
