# 08. Guestlist list + create/edit drawer

## Spec Section

[0026 §UI Notes](../../specs/0026-guestlists-and-custom-fields.md),
§Decisions Applied.

## Goal

Replace the `events/$eventSlug/guestlists` placeholder body with the guestlist list and the create/edit drawer. Includes plan-limit upgrade prompt.

## Design Alignment Follow-up

The implementation exists, but the final approved dashboard design changed
after the initial task batch. The required source of truth is now
`docs/designs/event-settings-guestlists/`:

- `guestlists.png`
- `edit-slug.png`
- `archived.png`
- `limit-reached.png`
- `view-only.png`
- `guestlists.html`

This follow-up replaces the older drawer-centric expectation with the approved
two-panel settings layout.

## Dependencies

- 07 (gql documents + hooks).

## Scope

- Page route: `apps/dashboard/src/routes/_app/$workspaceSlug/events/$eventSlug/settings/guestlists/index.tsx` — render the approved two-panel settings surface inside the existing event shell. The old `$eventSlug/guestlists` route redirects here.
- Container: `apps/dashboard/src/modules/guestlists/components/guestlist-list-page.tsx` — owns data fetching, filter state, permissions, mutation callbacks.
- View files (per dashboard conventions in operating manual §9): list header/toolbar, table, row, empty state.
- Left panel: guestlist rows show drag handle, color stripe/dot, name, Display prefix badge, custom-field count, Active/Archived badge, and overflow menu. Rows must not show slug as a primary row detail or raw IDs.
- List controls: search, Active/Archived/All filter, selected state, dnd-kit drag-and-drop sorting, and Move up / Move down fallback actions in row menus. Reorder is disabled without permission, on archived events, and for archived guestlists.
- Right panel: selected guestlist details with Details and Custom fields tabs.
- Details tab: primary fields are Name, Display prefix (`codePrefix`), Description, and Color. The UI label is "Display prefix"; helper text is "Used to generate attendee display IDs for this guestlist." The display-prefix warning appears only after the value is changed: "Changing the display prefix changes rendered attendee display IDs. Existing attendee records are not changed."
- Slug: slug remains editable but is not a primary details field. Normal details may show only a subtle "URL slug" row/link. Editing slug happens in the advanced/edit slug flow matching `edit-slug.png`, with regenerate-from-name and duplicate/invalid slug validation.
- Footer: left side shows Archive guestlist or Restore guestlist as a secondary action; right side shows Cancel and Save changes. Clean state reads "No unsaved changes." and disables save; dirty state reads "You have unsaved changes." and enables save. Archive must not be a large central content card.
- Plan-limit upgrade prompt: reuse the `0022` upgrade-prompt pattern when the active list count reaches the surfaced plan limit, and still handle the mutation's `PLAN_LIMIT_EXCEEDED` response as authoritative for races/stale data.
- State coverage: fully editable, view-only, archived event, archived guestlist selected, guestlist limit reached (`5 of 5 used`), empty guestlists, no search results, validation errors, and mutation errors.
- Mobile behavior: preserve the two-panel information hierarchy as responsive stacked sections; touch targets ≥44px on row action buttons.

## Non-scope

- Custom fields editor (Task 09).
- Attendee-related behavior.

## Implementation Notes

- Use the approved design artifacts as the UI source of truth, then adapt to the existing Tailwind/shadcn-style component system.
- Permission-aware affordances: hide create/edit/archive/restore when the viewer lacks the corresponding key.
- Wire the page into the existing event Settings submenu as Settings → Guestlists; keep route content owned by the guestlists module.
- Archived-event read-only: when the parent event is archived, the entire list becomes read-only (shell rule).
- Container vs view split per operating manual §9: container owns hooks + state; view files own JSX.
- Visible terminology is product-facing: "Display prefix" (not code prefix in UI), "Pinned" (not sticky in UI), "URL slug" only in the advanced slug affordance. Do not show custom-field keys, raw IDs, or GraphQL/database names.
- Use dnd-kit (`DndContext`, `SortableContext`, `useSortable`, `PointerSensor`, `KeyboardSensor`, `sortableKeyboardCoordinates`) for guestlist sorting.

## Likely Files / Modules

- `apps/dashboard/src/routes/_app/$workspaceSlug/events/$eventSlug/guestlists/index.tsx`.
- `apps/dashboard/src/modules/guestlists/components/{guestlist-list-page,guestlist-list-header,guestlist-list-table,guestlist-list-row,guestlist-empty-state,guestlist-drawer}.tsx`.
- `apps/dashboard/src/modules/guestlists/lib/sort-guestlists.ts` (+ unit test).

## Acceptance Criteria

- List renders the event guestlists in the approved left-panel layout; search and archived filter work.
- The selected guestlist appears in the approved right-panel layout with Details and Custom fields tabs.
- Create/edit submit succeeds; cache invalidates.
- Slug editing is hidden under the advanced/edit slug flow and validates duplicate/invalid slugs.
- Plan-limit upgrade prompt appears when the active guestlist count reaches the plan limit; mutation-level `PLAN_LIMIT_EXCEEDED` errors are rendered through the same upgrade path.
- Archive/restore actions are footer/secondary actions, not a large main form card.
- Permission-aware affordances respected.
- View-only, archived-event, and archived-guestlist read-only behavior works.

## Test Expectations

- Dashboard logic-only unit tests (`*.test.ts`) for guestlist sorting/reorder helpers, display-prefix suggestion helper, slug dirty-state computation, and details dirty-state computation.
- No JSX/render tests (per operating manual §13).

## Permission / Security Notes

- All affordances permission-gated by `guestlist.*` keys (UI hides; backend enforces).

## Activity Logging Notes

- Logged server-side via Task 05/06.

## Handoff Notes

- Task 09 mounts inside the same drawer as a sub-section.
