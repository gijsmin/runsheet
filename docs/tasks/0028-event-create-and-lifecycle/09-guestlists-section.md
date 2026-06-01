# 09. Guestlists section

## Spec Section

[0028 §UI Notes](../../specs/0028-event-create-and-lifecycle.md),
§Decisions Applied.

## Goal

Implement the Guestlists section: empty state, quick-add tray, inline row editor with color swatch, name, description, Duplicate, Remove.

## Dependencies

- 06.
- `0026` Task 08 (guestlist color-swatch component available for reuse if extracted).

## Scope

- Component: `apps/dashboard/src/modules/events/components/event-create-guestlists-section.tsx`.
- Empty state: "Add at least one guestlist." + hint "Use guestlists to group attendees by audience, team, or access level."
- Quick-add tray (always visible): `+ Guests`, `+ Crew`, `+ Artists`, `+ Press`, `+ Custom list`, `Copy from event` (ghost — stub for Task 14). Each button appends a new row with a pre-filled name + default color.
- Row editor component: `event-create-guestlist-row.tsx`. Columns: color swatch button (clickable to customize), name input, description input, Duplicate, Remove.
- Row actions always visible.
- Color swatch popover: reuse the swatch component from `0026` Task 08 if extracted; otherwise local component cycling through the seven default colors per design.

## Non-scope

- Custom fields editor (out of scope for Create Event MVP per spec — guestlists created here have no custom fields, which is fine).
- Submission logic (Task 11).
- Copy-from-event functionality (Task 14).

## Implementation Notes

- Form state mirrors the setup guestlist input shape: `name`, `description`, `color`.
- No checkbox column.
- No capacity input.
- No approval toggle.
- Common-list quick-adds seed the name only (`+ Guests` → name="Guests"); user can edit before submission.

## Likely Files / Modules

- `apps/dashboard/src/modules/events/components/event-create-guestlists-section.tsx`.
- `apps/dashboard/src/modules/events/components/event-create-guestlist-row.tsx`.
- `apps/dashboard/src/modules/events/lib/guestlist-row-helpers.ts` (+ unit tests for default-color cycling, dedupe-by-name within the form).

## Acceptance Criteria

- Empty state matches design copy.
- All six quick-add buttons work; `Copy from event` is a stub that does nothing visible (logs a console message or shows a tooltip).
- Row editor supports color, name, description, Duplicate, Remove.

## Test Expectations

- Unit tests for `guestlist-row-helpers.ts`.

## Permission / Security Notes

- N/A.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 11 reads guestlist count for the readiness state.
- Task 14 wires the `Copy from event` button.
