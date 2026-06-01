# 05. Promote shared activity helpers

## Goal

Move the helpers shared between the member activity tab (0006) and
the new workspace activity feed into a workspace-shared module, then
re-export from the members module to preserve existing imports.

## Dependencies

- 0006's existing helpers under
  `apps/dashboard/src/modules/workspaces/members/lib/`.

## Scope

- Move:
  - `groupActivityByPeriod(rows, now)` — Today / Yesterday / Earlier
    buckets.
  - `formatActivityRow(row)` — composes the summary from
    `activity_log.summary` + the action type icon.
  - `activityTypeLabel(type)` — per-type display label.
  - `activityTypeIcon(type)` — per-type icon descriptor.
- New location:
  `apps/dashboard/src/modules/workspaces/activity/lib/`.
- Add a thin re-export shim under the members module so existing
  imports continue to work without churn.
- Keep co-located `*.test.ts` files migrated alongside.

## Non-scope

- Renaming i18n keys. (Per the spec, key promotion to
  `activity.*` is a follow-up.)

## Implementation Notes

- "Local before shared" is satisfied because two surfaces now consume
  the helpers.

## Likely Files / Modules

- The new directory and the existing helper sources.

## Acceptance Criteria

- Members surface continues to use the helpers without behavior
  change.
- The new workspace activity page can import the helpers from the
  shared location.

## Test Expectations

- Existing helper tests continue to pass at the new location.

## Permission / Security Notes

- N/A.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 06 consumes the helpers.
