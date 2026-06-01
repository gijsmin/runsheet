# 12. Dashboard tests

## Goal

Cover the pure helpers from task 10 (and the extended activity
humanizer from task 09) with focused Vitest `*.test.ts` files.
**No** `.tsx` tests, **no** React Testing Library, **no** jsdom,
**no** MSW — this is the dashboard test convention.

## Dependencies

- 10 (helpers exist).
- 09 (activity-feed field labels extended).

## Scope

- `apps/dashboard/src/modules/workspaces/settings/lib/time-region-preferences.test.ts`:
  - Builds the correct single-field payload for each of
    `defaultTimezone`, `defaultLocale`, `startOfWeek` with
    string values.
  - Builds a `{ field: null }` payload when the value is `null`
    (clearing) for all three fields.
  - `getTimeRegionAutosaveDecision(...)` returns `noop` for
    identical normalized values and `save` for changes, including
    empty-string to `null` normalization.
  - `resolveTimeRegionFallback(...)` returns the documented
    fallback i18n keys for null preferences and no fallback for
    concrete values.
  - `resolveTimezonePreview(...)` returns browser-sourced preview
    data when no workspace timezone exists and workspace-sourced
    preview data when one does.
  - `mapTimeRegionError(...)` maps `INVALID_TIMEZONE` and
    `INVALID_INPUT` field paths to the documented i18n keys.
  - Cases for invalid locale and invalid start-of-week paths.
  - Unknown codes return the documented generic key.
  - Locale and start-of-week option helpers expose the curated
    values and expected i18n label keys.
- Extend `apps/dashboard/src/modules/workspaces/activity/lib/activity-feed.test.ts`
  with:
  - `workspace.updated` metadata for `default_timezone` renders
    "Default timezone".
  - `workspace.updated` metadata for `default_locale` renders
    "Default locale".
  - A direct single-field `start_of_week` change renders
    "Start of week".
  - `workspace.updated` metadata with `from: null` or `to: null`
    still renders the field delta with "Not set" for the null side.

## Non-scope

- Backend tests — task 07.
- Manual QA — task 13.
- Any test that renders JSX, uses `render()`, RTL, or jsdom.

## Implementation Notes

- Per [`apps/dashboard/CLAUDE.md`](../../../apps/dashboard/CLAUDE.md)
  and [operating-manual.md §13](../../dev/operating-manual.md):
  "Dashboard tests stay minimal and logic-only … Do not add
  frontend tests that render, stringify, or assert JSX. Do not
  use React Testing Library, jsdom, `render()`,
  `renderToStaticMarkup()`, or `*.test.tsx` files in the
  dashboard."
- The consolidated helper file gets one co-located `.test.ts`
  covering every exported helper.
- Use the existing Vitest setup; no additional dependencies are
  required for these tests.
- For the `resolveTimezone(null)` test, the assertion only needs
  to confirm `source === "browser"` and that `effective` is a
  non-empty string — the exact IANA value depends on the test
  environment's local timezone, which is not deterministic across
  CI runners. Do not pin a literal IANA string for the browser-
  fallback case.

## Likely Files / Modules

- `apps/dashboard/src/modules/workspaces/settings/lib/time-region-preferences.test.ts`
  (extend)
- `apps/dashboard/src/modules/workspaces/activity/lib/activity-feed.test.ts`
  (extend)

## Acceptance Criteria

- Every listed test case passes under `pnpm --filter @runsheet/dashboard test`.
- No `.tsx`, no `render(`, no `jsdom`, no RTL imports anywhere in
  the new test files.
- `pnpm typecheck` passes.
- Each helper exported by task 10 has at least one positive and
  one negative (where applicable) test case.

## Test Expectations

- This task **is** the dashboard test pass.

## Permission / Security Notes

- The tests assert that `mapTimeRegionError` does not leak server
  internals — generic codes route to a generic i18n key, not to a
  rendered server message.

## Activity Logging Notes

- The humanizer tests pin the activity-feed label shape for the
  three new snake_case keys. Do not loosen these assertions.

## Handoff Notes

- Task 13 runs the preview-workflow manual QA pass; the unit-test
  pass here is a precondition for it.
