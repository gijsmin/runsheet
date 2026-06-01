# 12. Detail drawer routing, Details/Overview tab, and custom-field values

Status: **not started**

## Spec Section

[0029 §UI Notes](../../specs/0029-attendees-custom-field-values-and-basic-item-assignment.md).

## Goal

Wire the detail drawer/pane and its tab routing, and implement the first tab (core
attendee fields + approve/decline) plus the custom-field **values** content.

## Design Reference

- `docs/designs/attendees/screens/detail.html` (+ `tablet-detail.html`).
- `docs/designs/attendees/components/{AttendeeDetailHeader,DetailTabs,DetailActionBar,QuickFields}.html`.
- **Tab set per the locked Task 01 decision.** The design shows **Overview / Items /
  Notes / Activity**. `0029` implements those four tabs only: custom-field values
  and related attendees live **inside the Overview/Details tab**; there is no
  standalone Fields or Related tab unless design sign-off amends Task 01 first.

## Dependencies

- 09 (hooks), 10 (surface shell + drawer route), 11 (shared field editor).

## Scope

- Detail drawer/pane rendered in the optional route from Task 10, with tab navigation
  via **`DrawerTabLink`** (current-tab ARIA state added in Task 14).
- `AttendeeDetailHeader`: name + status (`StatusCircle`, 3 statuses only) + rendered
  `displayId`.
- **Details/Overview tab:** name, email, guestlist, status, with **approve / decline**
  actions (and the destructive delete affordance routed through Task 14's
  confirmation); guestlist-change entry point.
- **Custom-field values:** rendered via the **shared field editor from Task 11**,
  presented inside the Details/Overview tab. View-only when the viewer lacks
  `attendee.update`.
- **Related attendees placement:** reserve the Overview section where Task 13 renders
  related attendees. Do not create a standalone Related tab.

## Non-scope

- Items/Notes/Activity tabs and the Overview related-attendees section (Task 13);
  permission/archived/mobile/a11y
  polish (Task 14).

## Implementation Notes

- Reuse the members `member-detail-drawer.tsx` routing/close pattern.
- Approve/decline call the Task 09 mutation hooks; idempotency is server-side.
- Do not render any issue/check-in/allocation affordance.

## Likely Files / Modules

- `apps/dashboard/src/modules/attendees/components/{attendee-detail-drawer,attendee-detail-header,attendee-detail-tabs,attendee-overview-tab}.tsx`.
- The optional drawer route file from Task 10.

## Acceptance Criteria

- [ ] Clicking a row opens the detail drawer; tab routing via `DrawerTabLink` works;
      close returns to the list.
- [ ] Header shows name + status (3 statuses) + display ID.
- [ ] Details/Overview tab shows core fields + approve/decline; guestlist-change
      entry point present.
- [ ] Custom-field values render via the shared editor inside Overview; view-only
      without `attendee.update`.
- [ ] Overview includes the placement for Task 13's related-attendees section; no
      standalone Fields or Related tab exists.

## Test Expectations

- [ ] Covered in Task 15 manual/design QA (detail, tabs) + dashboard logic (value
      form reducer, reused from Task 11).

## Validation

- [ ] `pnpm --filter @runsheet/dashboard typecheck`
- [ ] `pnpm --filter @runsheet/dashboard test -- src/modules/attendees`

## Permission / Security Notes

- Approve/decline gated by `attendee.approve`/`attendee.decline`; value edits by
  `attendee.update`; backend authoritative.

## Activity Logging Notes

- None (client-side).

## Handoff Notes

- Task 13 adds the remaining tabs into this drawer; Task 14 adds permission/archived/
  mobile/a11y behavior.
