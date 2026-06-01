# 08. Dates section

## Spec Section

[0028 §UI Notes](../../specs/0028-event-create-and-lifecycle.md),
§Decisions Applied, §Validation Rules.

## Goal

Implement the Dates section: empty state, quick-add tray, named row editor with start/end pickers, Show day toggle, Duplicate, Remove, inline validation messages.

## Dependencies

- 06.

## Scope

- Component: `apps/dashboard/src/modules/events/components/event-create-dates-section.tsx`.
- Empty state: "Add at least one Show day." + hint "Load-in, load-out, rehearsals and travel can be added too." Visible when there are zero date rows.
- Quick-add tray (always visible at the bottom of the section): `+ Show day`, `+ Load-in`, `+ Load-out`, `+ Rehearsal`, `+ Other`. Each button appends a new row with a pre-filled name and `isShowDay = true` only for the Show day button.
- Row editor component: `event-create-date-row.tsx`. Columns (desktop): name input | starts datetime picker | ends datetime picker | Show day toggle | Duplicate | Remove. Mobile: stacked card layout per spec §UI Notes.
- Show day toggle: pill button with off/on visual states matching the design (off: gray pill + dashed-border tick; on: green pill + solid-fill tick + "Show day" label).
- Inline validation messages (shown when applicable per row): "Add a start date and time.", "End must be after start.", "Add an end date and time.", and the non-blocking warning chip "Overlaps with \"X\" on Date".
- Row actions always visible (no hover-only).
- Pure helpers (`apps/dashboard/src/modules/events/lib/date-row-helpers.ts`):
  - `dateRowHasStartTime`, `dateRowHasEndTime`, `endAfterStart`, `findOverlapWarnings(rows)` (returns per-row warning strings; non-blocking).

## Non-scope

- Date pickers themselves (reuse existing primitives from `EventDateFormDialog` if extractable, otherwise use HTML `datetime-local` input — pick whichever is cleaner; do not introduce a new picker library).
- Submission logic (Task 11).

## Implementation Notes

- Reuse `fromDateTimeLocalValue` / `toDateTimeLocalValue` / `isEndAfterStart` helpers from `apps/dashboard/src/modules/events/lib/event-date-form.ts` where they apply.
- Multi-day rows: design supports a single row spanning multiple days via start/end datetime range (not five rows).
- Each quick-add seeds a row with `name` pre-filled — user can edit before/after.
- Validation messages are computed each render from the row state; they do not block input — only the bottom Create button (Task 11) gates submission.

## Likely Files / Modules

- `apps/dashboard/src/modules/events/components/event-create-dates-section.tsx`.
- `apps/dashboard/src/modules/events/components/event-create-date-row.tsx`.
- `apps/dashboard/src/modules/events/components/show-day-toggle.tsx` (extract if not already in `0025`).
- `apps/dashboard/src/modules/events/lib/date-row-helpers.ts` (+ unit tests).

## Acceptance Criteria

- Empty state copy matches design.
- All five quick-add buttons work.
- Row editor supports name + start + end + Show day toggle + Duplicate + Remove.
- Inline validation messages match the design copy exactly.
- Multi-day spans work as a single row.

## Test Expectations

- Unit tests for `date-row-helpers.ts` covering overlap detection, end-after-start, missing-start/missing-end cases.

## Permission / Security Notes

- N/A.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 11 reads the dates list and uses `findOverlapWarnings` for the readiness state machine.
- Task 12 stacks date rows into mobile cards.
