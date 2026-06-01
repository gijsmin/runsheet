# 03. Dashboard helper models and tests

## Spec Section

[0025 §Validation Rules](../../specs/0025-event-settings-and-memberships.md),
§Test Plan, §UI Notes.

## Objective

Create the pure dashboard helper layer for General autosave, quick-add chips,
date row validation, duplicate rows, remove guards, card banners, and save-state
aggregation.

## Context

Dashboard tests should stay pure-helper Vitest tests. The inline date editor and
page-level save tag are complex enough to deserve testable helpers before React
components are built.

## Dependencies

- Task 00.

## Files Likely Affected

- `apps/dashboard/src/modules/events/lib/event-settings-autosave.ts`
- `apps/dashboard/src/modules/events/lib/event-settings-autosave.test.ts`
- `apps/dashboard/src/modules/events/lib/event-date-form.ts`
- `apps/dashboard/src/modules/events/lib/event-date-form.test.ts`
- `apps/dashboard/src/modules/events/lib/event-date-chip.ts` (new)
- `apps/dashboard/src/modules/events/lib/event-date-chip.test.ts` (new)
- Optional new pure helper such as
  `apps/dashboard/src/modules/events/lib/event-settings-save-state.ts` and test.
- Mandatory pure helper for date refresh/save scheduling if needed by Task 05,
  for example `apps/dashboard/src/modules/events/lib/event-date-refresh.ts` and
  test.

## Concrete Implementation Steps

- Widen `EventSettingsField` to include `description` and `location`.
- Add `descriptionInvalid` and `locationInvalid` message keys.
- Add autosave decisions for description/location:
  - unchanged trimmed value is `noop`;
  - empty or whitespace-only submits `null`;
  - over max length is `invalid`;
  - changed valid text submits trimmed string;
  - post-save action is `none`.
- Add `EventDateChipKind` and `getChipRowDefaults(kind)` using snapshotted
  free-text chip label storage.
- Extend date helpers with:
  - row type that distinguishes draft/no-id and saved/id rows;
  - `validateEventDateRow(row, rows, context)` or equivalent;
  - `duplicateEventDateRow(row)`;
  - `getCardBannerState(rowValidations)`;
  - remove/last-date guard helper if kept separate;
  - `mapEventDateError` mapping for missing-end/network/server errors as needed.
- Add a pure save-state helper if page-level Saved/Saving state has non-trivial
  merging across field autosave and date mutations.
- Add a pure date refresh/save scheduler helper for Task 05 covering coalesced
  refreshes, pending-count save state, cleanup, stale slug/context protection,
  and failed-mutation behavior.
- Keep helpers free of React, urql, routing, and browser APIs.

## Acceptance Criteria

- Helpers encode the locked overlap, duplicate, last-date, chip, and save-state
  semantics.
- Unknown chip kind falls back to `other` semantics.
- Chip labels are snapshotted free text in `event_dates.name`; `other` stores
  `null`; only Show day sets `isShowDay`.
- Duplicate row copies name, show-day flag, starts, and ends verbatim but removes
  the persisted id.
- Row overlap uses half-open intervals; adjacent rows that touch do not overlap.
- Overlap/duplicate validation blocks commit before any create/update mutation.
- Banner state returns error over warning over null.
- Description/location autosave helper behavior is fully pinned.
- Date refresh/save scheduling behavior is pinned without rendering hooks.

## Testing Requirements

- Add Vitest coverage for every helper branch above.
- Use fake timers for refresh/save scheduling tests:
  - one refresh for a burst;
  - timer cleanup on unmount/context change;
  - no stale refresh for an old slug;
  - mutation failure does not schedule a success refresh;
  - pending count keeps Saving active until all mutations complete.
- Tests must not render JSX, use jsdom, React Testing Library, or MSW.
- Run targeted dashboard helper tests.

## Risks / Edge Cases

- Do not encode a new date `kind` or persistence enum in helpers.
- Native `datetime-local` timezone behavior is currently browser-local; tests
  should pin only the existing conversion behavior.
- Assert the helper's snapshotted label values directly; do not add a date
  `kind` enum or translation-key storage.

## Permission Keys Touched

None directly; helpers may consume booleans derived from permissions.

## Activity Log Entries

None.

## Handoff Notes

Tasks 04-07 should depend on these helpers rather than duplicating row
validation inside components.
