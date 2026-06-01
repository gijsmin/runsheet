# 10. Attendee surface shell, list, filters, and states

Status: **not started**

## Spec Section

[0029 §UI Notes](../../specs/0029-attendees-custom-field-values-and-basic-item-assignment.md).

## Goal

Replace the current attendees route stub with the event-scoped list + detail surface using
the verified pane/layout primitives, including search, filters, and all list states.

## Design Reference

- `docs/designs/attendees/screens/list.html` (+ `tablet-list.html`, `mobile-list.png`
  — **PNG only, no HTML companion**).
- `docs/designs/attendees/components/{AttendeesToolbar,AttendeeRow,AttendeeGroup,FilterChip,EmptyState,SkeletonState}.html`.
- `docs/designs/attendees/states/{empty-loading,interaction-states}.html`.

## Dependencies

- 09 (gql documents + hooks + permission helpers), 09a (DataTable virtualization),
  09b (DataTable grouping), 06a (`groupCounts`).

## Scope

- Replace `EventSectionPlaceholder` at
  `apps/dashboard/src/routes/_app/$workspaceSlug/events/$eventSlug/attendees/index.tsx`.
- Mount the list+detail surface under the `0024` shell using **`WorkspaceDetailLayout`**
  + `WorkspacePaneBody/Topbar` + the **canonical event UUID from `EventProvider`**
  (not the slug). Container/view split mirroring
  `apps/dashboard/src/modules/workspaces/members/components/members-list-view.tsx`.
- Add the concrete optional drawer route
  `attendees/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}.tsx`
  (detail wiring lands in Task 12; this task adds the route shell + index/close).
- **List** via `DataTable`: rows show the rendered display ID (JetBrains Mono), name,
  guestlist, and lifecycle status via `StatusCircle` — **map only
  `pending`/`approved`/`declined`; do not render the design's `issued`/`checked-in`
  groups**. **No avatars.** 36px status-first row density.
- **Virtualized + status-grouped** via the **generic** DataTable capabilities (Tasks
  09a/09b) — not attendees-only logic, not `members-list-view.tsx`. The attendees module
  supplies **config only**: `getGroupKey = row => row.status`; deterministic group order
  **pending → approved → declined**; **i18n** status labels/icons passed as props (never
  hardcoded, never inside DataTable); per-group `count` from the connection's
  `groupCounts`; the 36px status-first row renderer; row actions; active selection/drawer
  state. Status sections are **collapsible** (keyboard-operable, `aria-expanded`,
  labeled).
- **Group counts are facet counts** (Rule from spec §UI Notes): render **all configured
  status sections** using `groupCounts`, filling missing statuses with `0`; the rows
  connection is the source of truth for which rows render; never infer row availability
  from counts.
- **Virtualization + paginated load-more:** the module (via its Task 09 hook) loads the
  next page as the user nears the end of the loaded range, so the list is usable before
  all attendees are fetched; load-more, and drawer open/close, must **not** reset scroll,
  collapsed groups, active row, or drawer state. Reset the virtualizer measurement cache
  + scroll only when the result set actually changes.
- **Search + filters** via `WorkspaceListSearchAndTabs`: text search + guestlist +
  status filters. Search accepts a rendered display ID (`VIP-42`) using
  `parseAttendeeDisplayId` from `@runsheet/validation` (accept stale prefixes).
  Design IDs like `AT-1248` are **illustrative**; real IDs are guestlist
  `code_prefix` + `display_number`.
- **States** via `DataTable.EmptyState` / `DataTable.ErrorState`: loading/skeleton,
  empty, filtered-empty, error.
- **Batch-selection is future reference** (briefing/export/batch lifecycle is out of
  scope); include basic multi-select only if explicitly required later.

## Non-scope

- Create/edit forms (Task 11); detail tabs (Tasks 12/13); permission/archived/mobile/
  a11y polish (Task 14). **No** issue/check-in/allocation/batch/export affordances.

## Implementation Notes

- Do **not** use the inline guestlist editor pattern; attendees are operational and
  use the members-style DataTable + drawer.
- No new visual pattern, custom pane, or avatar — compose the verified primitives.

## Likely Files / Modules

- `apps/dashboard/src/routes/_app/$workspaceSlug/events/$eventSlug/attendees/index.tsx`
  and `.../attendees/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}.tsx`.
- `apps/dashboard/src/modules/attendees/components/{attendees-list-page,attendees-list-view,attendees-list-table,attendees-toolbar}.tsx`.
- `apps/dashboard/src/modules/attendees/lib/display-id.ts` (thin wrappers around
  `@runsheet/validation`, if needed).

## Acceptance Criteria

- [ ] Current route stub replaced; list+detail mounted via `WorkspaceDetailLayout` using the
      event UUID; container/view split mirrors members.
- [ ] Drawer optional route exists with index/close behavior.
- [ ] List renders display ID (mono), name, guestlist, `StatusCircle` (3 statuses
      only), no avatars, 36px density.
- [ ] Search + guestlist/status filters work; display-ID search parses correctly.
- [ ] Loading/empty/filtered-empty/error states render.
- [ ] List is virtualized (only visible rows mount) and **status-grouped** via the
      generic DataTable (09a/09b); default order pending → approved → declined; sections
      collapsible (keyboard + `aria-expanded`).
- [ ] Group headers show translated status label + server `groupCounts`; all configured
      status sections render (missing filled with 0); counts never infer row availability.
- [ ] Paginated load-more (owned by the module) keeps the list usable before all rows
      load; load-more and drawer open/close preserve scroll, collapsed groups, active
      row, and drawer state.

## Test Expectations

- [ ] Covered in Task 15 dashboard logic (display-ID format/parse, filter/search
      state) + manual/design QA (list, states).

## Validation

- [ ] `pnpm --filter @runsheet/dashboard typecheck`
- [ ] `pnpm --filter @runsheet/dashboard test -- src/modules/attendees`

## Permission / Security Notes

- When the viewer lacks `attendee.view`, show an access-limited state (not an empty
  list) and pause queries — full behavior in Task 14; this task leaves the hook in place.

## Activity Logging Notes

- None (client-side).

## Handoff Notes

- Task 11 adds create/edit; Task 12 wires the detail drawer into this route.
