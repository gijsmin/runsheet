# 03. Resolver and cursor encoding

## Goal

Implement the `workspaceActivity` resolver per
[0013 §Resolver behavior](../../specs/0013-workspace-activity-feed.md),
plus the cursor encode/decode helper.

## Dependencies

- Task 02.

## Scope

- Add `apps/api/src/modules/activity/queries/workspace-activity.ts`:
  - `requireAuth(ctx)`.
  - `requireWorkspacePermission(ctx, workspaceId, "activity.view")`.
  - Parse the cursor; reject `INVALID_INPUT` on a bad cursor.
  - Reject `INVALID_INPUT` when `since >= until`.
  - Build the `accessibleEventIds` value via the helper from task 02.
  - Call the repo helper to fetch `first + 1` rows.
  - Map rows through the existing `ActivityLogEntry` mapper.
  - Return `{ edges, pageInfo }` with cursor encoded as
    base64(`{ createdAt, id }`).
- Add `apps/api/src/modules/activity/cursor.ts` with `encodeCursor`,
  `decodeCursor`, and round-trip unit tests.

## Likely Files / Modules

- `apps/api/src/modules/activity/queries/workspace-activity.ts` (new)
- `apps/api/src/modules/activity/cursor.ts` (new)
- `apps/api/src/modules/activity/cursor.test.ts` (new)

## Acceptance Criteria

- Resolver typechecks and matches the spec semantics.
- `FORBIDDEN` returned when the caller lacks `activity.view`.
- Cursor encode/decode round-trips correctly.

## Test Expectations

- Pure unit tests for the cursor helper.
- Integration coverage lives in task 09.

## Permission / Security Notes

- `activity.view` is the gate; the resolver also limits event-scoped
  rows to events the caller can access.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 09 covers the integration tests.
