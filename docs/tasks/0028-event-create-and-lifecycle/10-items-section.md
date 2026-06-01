# 10. Items section

## Spec Section

[0028 §UI Notes](../../specs/0028-event-create-and-lifecycle.md),
§Decisions Applied, §Validation Rules.

## Goal

Implement the Items section: empty state, quick-add tray, inline row editor with icon, name, category select, applies-to control, Duplicate, Remove.

## Dependencies

- 06.
- `0027` Task 08 (item applies-to control component extracted for reuse).

## Scope

- Component: `apps/dashboard/src/modules/events/components/event-create-items-section.tsx`.
- Empty state: "Add items if attendees need tickets, wristbands, vouchers, or passes." + hint "Items are optional and can be added later."
- Quick-add tray (always visible): `+ Ticket`, `+ Crew wristband`, `+ Meal voucher`, `+ Parking pass`, `+ Custom item`, `Copy from event` (ghost — stub for Task 14). Each common button seeds name + category per design (Ticket→Access, Crew wristband→Access, Meal voucher→Voucher, Parking pass→Logistics).
- Row editor component: `event-create-item-row.tsx`. Columns: icon button (clickable to customize, optional at MVP — can be a static glyph if extracting an icon picker is out of scope here), name input, category select (five options: Access / Voucher / Logistics / Merch / Other), applies-to control (Specific dates… | Not date-specific), Duplicate, Remove.
- Applies-to control: pill toggle. When "Specific dates…" is selected, a popover/multi-select shows the dates configured in the Dates section (Task 08) and lets the user pick one or more. Stores `eventDateIndices: number[]` referencing position in the `dates` form array.
- Row actions always visible.
- Supports the amended `0027` item-wide `quantityLimit` and guestlist
  targeting once Task 01 finalizes the nested setup reference shape. No per-date
  limits/caps, required/optional, or other advanced settings.

## Non-scope

- Per-date quantity limits/caps and advanced item settings (spec non-goals).
- Submission logic (Task 11).
- Copy-from-event behavior (Task 14).

## Implementation Notes

- Form state mirrors the setup item input shape: `name`,
  `description` (optional, hidden in row UI per design), `category`,
  `appliesToMode`, `quantityLimit`, `color`, `icon`, `eventDateIndices`, and
  the nested guestlist-targeting reference shape finalized in Task 01.
- The applies-to popover renders a checkbox list of dates from the parent form's `dates` array; selected indices are written back to the item row.
- When `appliesToMode = NOT_DATE_SPECIFIC`, `eventDateIndices` is cleared.
- Reuse any applies-to or icon-picker component extracted from `0027` Task 08 if extracted cleanly.

## Likely Files / Modules

- `apps/dashboard/src/modules/events/components/event-create-items-section.tsx`.
- `apps/dashboard/src/modules/events/components/event-create-item-row.tsx`.
- `apps/dashboard/src/modules/events/components/event-create-applies-to-control.tsx` (may be a shared component with `0027`).
- `apps/dashboard/src/modules/events/lib/item-row-helpers.ts` (+ unit tests for quick-add seeding, applies-to mode mutual exclusion, indices clearing).

## Acceptance Criteria

- Empty state matches design copy.
- All six quick-add buttons work; common ones seed correct name + category.
- Row editor supports name, category, applies-to (with date picker scoped to the form's dates), Duplicate, Remove.
- Item-wide `quantityLimit` and guestlist targeting match the amended `0027`
  definition model; per-date limits/caps and advanced fields remain hidden.

## Test Expectations

- Unit tests for `item-row-helpers.ts`.

## Permission / Security Notes

- N/A.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 11 reads items list for the readiness state (items are optional, so they don't gate Create).
- Task 14 wires the `Copy from event` button.
