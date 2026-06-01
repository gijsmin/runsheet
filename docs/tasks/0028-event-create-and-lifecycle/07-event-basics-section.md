# 07. Event basics section

## Spec Section

[0028 §UI Notes](../../specs/0028-event-create-and-lifecycle.md),
§Decisions Applied, §Validation Rules.

## Goal

Implement the Event basics section: name (required), internal description (optional), banner (optional), location (optional), timezone (required, prefilled).

## Dependencies

- 06.

## Scope

- Component: `apps/dashboard/src/modules/events/components/event-create-basics-section.tsx`.
- Fields (use `SettingsPanelGroup` + `SettingsPanelRow*` patterns):
  1. **Event name** — required text input; placeholder "e.g. Product Launch Night"; helper text "Shown in lists, briefings, and attendee-facing pages." per design.
  2. **Internal description** — optional textarea; `[Optional]` pill; helper "Visible to your workspace only. Not shown to attendees."; placeholder per design.
  3. **Banner** — optional; reuse `EventImageControl` (from `0025`) for upload/preview/replace/remove. Helper "Shown on invites, attendee pages, and check-in screens. PNG or JPG, at least 1600×600." Drop zone copy from design.
  4. **Location** — optional text input; helper "Used for attendee information and timezone suggestions."; placeholder "Venue, address, or city".
  5. **Timezone** — required combobox; reuse `EventTimezoneSelect` (from `0025`); prefill from workspace `default_timezone`; helper "All event dates use this timezone unless changed later."
- All copy strings verbatim from `docs/designs/templates/create-event.html` v13.
- Field-level validation feedback: required-field errors surface inline below the input only on submit attempt (not during typing) per the design's calmer pattern.

## Non-scope

- Submission logic (Task 06 container + Task 11 footer).
- Dates / guestlists / items (Tasks 08–10).

## Implementation Notes

- Use the existing `EventImageControl` + `EventTimezoneSelect`; do not re-extract from `0025`.
- The container (Task 06) passes a `value` + `onChange` per field; this component is presentational.
- Required-field indicator: design uses no explicit "*" — instead the helper text says "required" implicitly via field semantics. Match the design.

## Likely Files / Modules

- `apps/dashboard/src/modules/events/components/event-create-basics-section.tsx`.

## Acceptance Criteria

- All five fields render with the exact design copy.
- Banner upload works end-to-end (existing flow).
- Timezone prefills from workspace default.
- Component is purely presentational; no direct mutation calls.

## Test Expectations

- No dedicated tests (thin composition of hooks + JSX per operating manual §13).

## Permission / Security Notes

- No new permission gating; the page already requires `event.create`.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 11 reads this section's values via the form state shared with the container.
