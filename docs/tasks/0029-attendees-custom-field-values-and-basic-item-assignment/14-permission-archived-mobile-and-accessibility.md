# 14. Permission-aware, archived, mobile, and accessibility behavior

Status: **not started**

## Spec Section

[0029 §UI Notes](../../specs/0029-attendees-custom-field-values-and-basic-item-assignment.md)
(permission-aware affordances, mobile/accessibility).

## Goal

Apply the cross-cutting UI behavior across the list and detail surface: permission
gating, access-limited and read-only states, archived-event behavior, mobile layout,
and accessibility.

## Design Reference

- `docs/designs/attendees/screens/{mobile-detail,mobile-filters}.html` (HTML
  companions) and `mobile-list.png` (**PNG only**), `tablet-*.html`.
- `docs/designs/attendees/states/interaction-states.html`.

## Dependencies

- 10, 11, 12, 13.

## Scope

- **Permission-aware affordances** per action, using the Task 09 helpers (which read
  the task-04 constants): hide/disable create, approve/decline, edit, delete, assign,
  notes/related manage when the key is absent. Disabled/read-only affordances stay
  keyboard reachable with clear labels.
- **Access-limited state:** when the viewer lacks `attendee.view`, show an
  access-limited state (not an empty list) and **pause queries**.
- **Archived event ⇒ read-only:** all mutations hidden/disabled; backend also
  rejects via `assertEventEditable`.
- **Status surface:** confirm only `pending`/`approved`/`declined` render anywhere
  (no `issued`/`checked-in`).
- **Mobile/tablet:** the list↔detail swap fits the event shell's mobile behavior
  without overlapping toolbar, filters, or drawer content; filters use the mobile
  sheet (`mobile-filters.html`).
- **Accessibility:** drawer focus is trapped while open and returns to the triggering
  row/action on close; `DrawerTabLink` exposes current-tab ARIA state; destructive
  actions (delete) require confirmation and are keyboard reachable.

## Non-scope

- New tabs/forms (Tasks 11–13); backend enforcement (Tasks 06/07/08).

## Implementation Notes

- Reuse the members/guestlists patterns for access-limited and archived read-only
  states; do not invent a new pattern.
- Destructive delete confirmation routes through the existing confirm dialog
  primitive.

## Likely Files / Modules

- `apps/dashboard/src/modules/attendees/components/*` (affordance gating across list,
  drawer header/action bar, and tabs).

## Acceptance Criteria

- [ ] Every mutating affordance is permission-gated via the task-09 helpers.
- [ ] Access-limited state shown (not empty list) and queries paused without
      `attendee.view`.
- [ ] Archived event is read-only in the UI; status surface limited to 3 statuses.
- [ ] Mobile list/detail/filters fit the event shell; no overlap.
- [ ] Drawer focus trapped + returned on close; `DrawerTabLink` ARIA current-tab;
      destructive actions confirmed + keyboard reachable.

## Test Expectations

- [ ] Covered in Task 15 dashboard logic (permission-affordance helpers) + manual/
      design QA (archived/read-only, access-limited, mobile detail/filters, a11y).

## Validation

- [ ] `pnpm --filter @runsheet/dashboard typecheck`
- [ ] `pnpm --filter @runsheet/dashboard test -- src/modules/attendees`

## Permission / Security Notes

- UI gating mirrors backend keys but is not a substitute; the backend (Tasks 06/07/08)
  remains authoritative for every read and write.

## Activity Logging Notes

- None (client-side).

## Handoff Notes

- Task 15 verifies these behaviors via dashboard logic tests + the manual/design-QA
  checklist.
