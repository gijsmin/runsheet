# 13. Items, Notes, related section, and Activity tab

Status: **not started**

## Spec Section

[0029 §UI Notes](../../specs/0029-attendees-custom-field-values-and-basic-item-assignment.md).

## Goal

Implement the remaining detail content: assigned Items (assign/remove only), Notes,
the Overview related-attendees section, and Activity.

## Design Reference

- `docs/designs/attendees/components/{AssignedItemsSection,AssignedItemRow}.html`.
- `docs/designs/attendees/states/` empty variants (NoAssignedItems / NoNotes /
  NoActivity).
- **Exclude `IssuedItemRow.html`** and any issued/issuing/check-in UI.

## Dependencies

- 09 (hooks), 12 (detail drawer + tab routing).

## Scope

- **Items tab:** list the attendee's `approved` assigned items with an **assign** and
  **remove** affordance only. **No** issue button, check-in UI, allocation UI, or
  status controls. **Assigned-items boundary:** surface only `approved` rows + remove;
  **do not** render `pending`/`declined`/`revoked` or a request/approval/revocation
  flow. **Do not build `IssuedItemRow`.**
- **Notes tab:** list notes with add / edit / delete (soft) via the Task 09 hooks;
  empty state.
- **Related attendees section:** list related attendees with add / remove
  (same-event picker) **inside the Overview tab from Task 12**. There is no
  standalone Related tab in `0029`.
- **Activity tab:** render the attendee's activity via the `attendeeActivity` query
  (Tasks 05/06). Also extend the existing dashboard activity display helpers so
  `attendee.*` and `assigned_item.*` rows have meaningful labels, icons, tone, and
  metadata summaries instead of falling back to generic "Recorded activity".

## Non-scope

- Issue/check-in/allocation/batch/export UI; permission/archived/mobile/a11y polish
  (Task 14).

## Implementation Notes

- The assign picker uses the eligible-items query (item not deleted, attendee scope,
  guestlist targeting, date scoping enforced server-side in Task 08); the UI may
  pre-filter for UX but the server is authoritative.
- Empty states reuse `DataTable.EmptyState` / the design empty variants.

## Likely Files / Modules

- `apps/dashboard/src/modules/attendees/components/{attendee-items-tab,attendee-notes-tab,attendee-related-section,attendee-activity-tab}.tsx`.
- `apps/dashboard/src/modules/workspaces/activity/lib/{activity-type-display,activity-format}.ts`.

## Acceptance Criteria

- [ ] Items tab shows `approved` assigned items with assign/remove only — no issue/
      check-in/allocation/status UI; `IssuedItemRow` not built.
- [ ] Notes tab supports add/edit/delete (soft) with an empty state.
- [ ] Related attendees render inside Overview with same-event add/remove; no
      standalone Related tab exists.
- [ ] Activity tab renders `attendeeActivity` results.
- [ ] Dashboard activity labels/icons/formatting cover all `attendee.*` and
      `assigned_item.*` activity types used by `0029`.

## Test Expectations

- [ ] Covered in Task 15 manual/design QA (items assign/remove with no issue button;
      notes; related section in Overview; activity) + dashboard logic tests for
      attendee activity labels/icons/formatting + the no-flow assertion (backend).

## Validation

- [ ] `pnpm --filter @runsheet/dashboard typecheck`
- [ ] `pnpm --filter @runsheet/dashboard test -- src/modules/attendees`

## Permission / Security Notes

- Items gated by `item.assign`; notes by `attendee.notes.*`; related by
  `attendee.related.*`; activity by both `event.activity.view` and
  `attendee.activity.view`. Backend authoritative.

## Activity Logging Notes

- None recorded client-side; the Activity tab reads the log.

## Handoff Notes

- Task 14 adds permission-aware/read-only/archived/mobile/a11y behavior across all tabs.
