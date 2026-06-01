# 10. Dashboard formatting + fallback helpers

## Goal

Co-locate the pure helpers that task 09's Time & region section
needs: payload builder for the `updateWorkspace` mutation, a
fallback / source resolver for null preferences, an error mapper
for the new server-side error codes, and a small option-mapping
helper for the start-of-week display labels. Dashboard-local only;
no new shared package.

## Dependencies

- 08 (hook surface confirmed).
- 09 (this task's consumers — implementation can land in the same
  PR as 09 but the file boundary stays separate).

## Scope

- Implement the pure dashboard-local helpers in
  `apps/dashboard/src/modules/workspaces/settings/lib/time-region-preferences.ts`.
  The shipped implementation consolidates the payload builder,
  autosave decision, fallback resolver, timezone preview, error
  mapper, and option mappings in this file instead of splitting
  them across several one-function files.
- Export:
  - `buildTimeRegionUpdatePayload` — builds a single-field
    `UpdateWorkspaceInput` payload and preserves explicit `null`.
  - `getTimeRegionAutosaveDecision` — normalizes draft values,
    returns `noop` for unchanged values, and returns a submit
    payload for changed values.
  - `resolveTimeRegionFallback` — maps null preferences to the
    documented fallback i18n keys.
  - `resolveTimezonePreview` — resolves the effective timezone
    from the workspace value or browser fallback and returns the
    formatted preview text/source data.
  - `mapTimeRegionError` — maps `INVALID_TIMEZONE`,
    `INVALID_INPUT` field paths, and unknown errors to the
    documented i18n keys.
  - `getWorkspaceLocaleOptions` and
    `getWorkspaceStartOfWeekOptions` — expose typed option values
    and i18n label keys.

## Non-scope

- The section UI — task 09.
- i18n keys themselves — task 11.
- Tests — task 12 (which exercises every helper exported here).
- Promoting any of these helpers to `@runsheet/i18n` or any
  shared package — explicitly deferred until a second app needs
  them.

## Implementation Notes

- Per [operating-manual.md §12](../../dev/operating-manual.md),
  local before shared: keep helpers beside the consuming feature.
  Do not promote to `@runsheet/ui` or `@runsheet/i18n`.
- Keep the consolidated helper module focused and named for the
  feature; do not hide the logic in a generic `utils.ts`.
- Follow [operating-manual.md §12](../../dev/operating-manual.md)
  for short one-line JSDoc on exported helper functions.
- Keep the preview formatter deterministic for tests by accepting
  explicit `now`, `locale`, and `browserTimezone` inputs. Do not
  persist or log the derived preview string.
- Do not import gql.tada types directly; accept narrow plain
  types so the helpers stay testable.

## Likely Files / Modules

- `apps/dashboard/src/modules/workspaces/settings/lib/time-region-preferences.ts`

## Acceptance Criteria

- Each helper is a pure function (no persistent side effects,
  deterministic for given explicit inputs) and is exported from
  `time-region-preferences.ts`.
- `resolveTimezonePreview({ timezone: null, browserTimezone })`
  returns browser-sourced preview data when a browser timezone is
  available; passing a workspace timezone returns workspace-sourced
  preview data.
- `mapTimeRegionError` returns the correct i18n key for each
  documented error case and a generic key for unknown codes.
- The start-of-week mapping returns the i18n key for each of
  `SUNDAY`, `MONDAY`.
- `pnpm typecheck` passes.

## Test Expectations

- Task 12 unit-tests every helper exported here. This task does
  not include test files.

## Permission / Security Notes

- N/A. Helpers run on the client; they do not gate any backend
  action.

## Activity Logging Notes

- N/A. These helpers do not write activity.

## Handoff Notes

- Task 09's `time-region-section.tsx` imports every helper
  exported here.
- Task 11's i18n keys are referenced by name from this task's
  helpers; ensure the key names line up.
- Task 12 covers the helpers with Vitest `*.test.ts` files.
