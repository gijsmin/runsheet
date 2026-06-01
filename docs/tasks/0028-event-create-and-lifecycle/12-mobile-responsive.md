# 12. Mobile responsive behavior

## Spec Section

[0028 §UI Notes](../../specs/0028-event-create-and-lifecycle.md).

## Goal

Apply mobile responsive behavior: sticky bottom action with `env(safe-area-inset-bottom)`, single-column layout, card stacking for date/guestlist/item rows, ≥44px touch targets, no horizontal scroll.

## Dependencies

- 11.

## Scope

- Sticky mobile footer: `event-create-footer.tsx` (from Task 11) gains a mobile variant — `position: sticky; bottom: 0; padding-bottom: env(safe-area-inset-bottom);` on small viewports. Use the existing mobile breakpoint tokens from `@runsheet/ui`.
- Mobile readiness string: use `getMobileReadinessMessage` for the smaller status line.
- Row stacking:
  - Date row: name input + actions on top line; start/end pickers full-width below; Show day toggle + meta below.
  - Guestlist row: color + name + actions on top; description full-width below.
  - Item row: icon + name + actions on top; category + applies-to stacked below.
- Touch targets ≥44px on row action buttons (Duplicate, Remove) per design.
- Sidebar collapses behind menu on mobile (existing shell behavior — verify the workspace shell respects this).
- No horizontal scroll — test by setting viewport to 320px wide.
- Padding adjustments per design (smaller side padding on mobile).

## Non-scope

- Touch gestures (drag-to-reorder, swipe-to-delete) — not in MVP.

## Implementation Notes

- Use Tailwind responsive utilities (`md:` / `sm:` prefixes) matching the existing design-system v2.5 patterns.
- Test on iOS Safari and Chrome mobile DevTools at 320px, 375px, 414px widths.

## Likely Files / Modules

- All section component files (Tasks 07–10) gain mobile-responsive classNames.
- `apps/dashboard/src/modules/events/components/event-create-footer.tsx` (gains sticky variant).

## Acceptance Criteria

- Layout single-column on mobile (≤760px).
- Sticky bottom footer respects `env(safe-area-inset-bottom)` on notched devices.
- ≥44px touch targets on row action buttons.
- No horizontal scroll at 320px wide.

## Test Expectations

- Manual verification on mobile DevTools at three widths.
- Logic-only test: `getMobileReadinessMessage` covered in Task 11.

## Permission / Security Notes

- N/A.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 15 includes mobile in the manual QA checklist.
