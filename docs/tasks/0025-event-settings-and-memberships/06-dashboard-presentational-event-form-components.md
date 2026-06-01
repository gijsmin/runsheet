# 06. Dashboard presentational event form components

## Spec Section

[0025 §UI Notes](../../specs/0025-event-settings-and-memberships.md),
§Reusable component plan.

## Objective

Build the reusable presentational components for Event basics and inline date
editing, without embedding create-vs-settings commit semantics.

## Context

Spec 0025 owns shared event form primitives for future 0028 consumption.
Sections must be presentational; settings-specific commit behavior belongs in
`EventBasicsSettingsForm`.

## Dependencies

- Task 03.

## Files Likely Affected

- `apps/dashboard/src/modules/events/components/event-basics-section.tsx` (new)
- `apps/dashboard/src/modules/events/components/event-date-ranges-section.tsx`
  (new)
- `apps/dashboard/src/modules/events/components/event-date-row.tsx` (new)
- `apps/dashboard/src/modules/events/components/show-day-toggle.tsx` (new)
- `apps/dashboard/src/modules/events/components/event-image-control.tsx` (reused)
- `apps/dashboard/src/modules/events/components/event-timezone-field.tsx` (reused)
- `apps/dashboard/src/modules/events/components/event-slug-change-confirm-dialog.tsx`
  (reused by wrapper)

## Concrete Implementation Steps

- Implement `ShowDayToggle` as a button with visible "Show day" label and
  `aria-pressed`; when disabled, keep it inspectable and prevent toggling per
  spec.
- Implement `EventDateRow` with name input, native `datetime-local` starts/ends
  inputs, Show day toggle, duplicate/remove controls, inline error captions, and
  blocking overlap/duplicate validation state.
- Implement mobile layout with stacked date rows and 44 x 44 action touch
  targets.
- Implement `EventDateRangesSection` with sorted rows, card-level banner, quick
  add tray, add label, and chip buttons.
- Implement `EventBasicsSection` for image, name, slug, description, location,
  and timezone fields; keep it presentational and controlled by passed form
  props/callbacks.
- Do not add a `mode` prop to presentational sections.
- Use existing `@runsheet/ui` primitives and design-token mapping from the
  spec. Avoid nested cards.
- Keep all commit/network behavior out of these components.

## Acceptance Criteria

- Components render the required controls and states but do not call mutations
  directly.
- `ShowDayToggle` exposes the Show day control accessibly by keyboard and screen
  readers.
- Disabled/read-only states hide chip tray, duplicate, and remove where
  specified, and prevent accidental toggles.
- Date rows have stable dimensions and do not shift layout during validation.
- Mobile layout follows the spec's stacked behavior.
- Components can be reused by a future create wrapper without settings-specific
  logic.

## Testing Requirements

- No JSX/render tests per dashboard convention.
- Behavior that can be expressed in pure helpers must be covered by Task 03.
- Run `pnpm typecheck`.

## Risks / Edge Cases

- Do not duplicate validation rules inside components; consume Task 03 helper
  results.
- Avoid adding create-flow behavior for 0028 now.
- Avoid relying on text-only buttons where an icon button is expected for row
  actions; use lucide icons with accessible labels.

## Permission Keys Touched

None directly. Components receive disabled/read-only props.

## Activity Log Entries

None.

## Handoff Notes

Task 07 wires these components into the Settings page and owns commit semantics.
