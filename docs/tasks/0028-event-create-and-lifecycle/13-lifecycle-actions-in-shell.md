# 13. Lifecycle actions in shell header

## Spec Section

[0028 §State Transitions](../../specs/0028-event-create-and-lifecycle.md),
§UI Notes, §API or Handler Changes (lifecycle subsection).

## Goal

Wire existing `activateEvent`, `archiveEvent`, `restoreEvent`, and `deleteEvent` into the `0024` shell header action slot, with confirmation dialogs, status-aware visibility, and permission gating.

## Dependencies

- `0024` Task 11 (shell + header action slot exists).
- 05 (lifecycle hooks).

## Scope

- New component: `apps/dashboard/src/modules/events/components/event-lifecycle-menu.tsx` — renders the shell header action menu. Items shown depend on event status + permissions:
  - `active`: "Archive" (gated by `event.archive`), "Delete" (gated by `event.delete`), "Settings" link (always shown if `event.settings.manage`).
  - `archived`: "Restore" (gated by `event.restore`), "Delete" (gated by `event.delete`).
  - `draft` (legacy): "Activate" (gated by `event.update`), "Delete" — note: with `0028` shipped, new events skip draft state; this branch only matters for any pre-existing draft events created before the new flow shipped.
- Confirmation dialogs (reuse existing `Dialog` primitive from `@runsheet/ui`):
  - Archive: "Archive this event?" + description + Cancel / Archive (destructive variant).
  - Restore: "Restore this event?" + description + Cancel / Restore.
  - Delete: "Delete this event?" + description warning about non-destructive soft-delete + Cancel / Delete (destructive variant).
- Header menu boundary: include a link "Edit in Settings" pointing to the Settings → General route. The menu must NOT open a competing full edit form for existing event details.
- Wire into the shell: register the menu via the `0024` shell action slot API per the established pattern (verify existing pattern in `event-shell-layout.tsx` from `0024` Task 10).

## Non-scope

- New permission keys (none needed — existing keys cover all actions).
- Backend changes (existing mutations + Task 04's `event.activated` activity).

## Implementation Notes

- After each lifecycle mutation, refetch the `EventBySlugQuery` so the shell + nav + status badge update.
- Archive cascade behavior on event_dates is server-side (per existing implementation); the UI doesn't need to handle the cascade.
- The "Activate" action is rarely seen by users in the new world but kept for legacy/internal draft events. Archived events use the `restoreEvent` mutation.
- Permission-aware rendering: if the viewer has none of the keys, show no menu (not even an empty trigger).

## Likely Files / Modules

- `apps/dashboard/src/modules/events/components/event-lifecycle-menu.tsx`.
- `apps/dashboard/src/modules/events/components/event-lifecycle-confirm-dialog.tsx` (one component handling all three confirmation types).
- Shell wiring file from `0024` Task 10 (`event-shell-layout.tsx` or equivalent).

## Acceptance Criteria

- Menu renders correct items per status + permission.
- All three confirmations work; mutations execute; status updates in the shell.
- "Edit in Settings" link present.
- No competing full edit form opens from the menu.

## Test Expectations

- Logic-only unit test for the menu-items-computation helper given `{ status, permissions }` → expected menu items.

## Permission / Security Notes

- Each action gated by the corresponding event-scoped key; backend enforces.

## Activity Logging Notes

- Server-side recording covers `event.archived`, `event.restored`, `event.deleted`, and, if Task 04 confirms it, `event.activated` for draft → active transitions.

## Handoff Notes

- Task 15 covers the lifecycle menu in the manual QA checklist.
