# 10. Partner surface shell, list, filters, and states

Status: **not started**

## Spec Section

[0030 §UI Notes](../../specs/0030-workspace-partners-and-partner-contacts.md).

## Goal

Add the workspace-scoped partners route and the list surface using the verified pane/layout
primitives, including search, the status tabs + type filter, and all list states (incl. the static
access-limited state).

## Design Reference

- `docs/designs/partners/partners-list.png` — list columns/density/avatars, toolbar (search "by name
  or domain", **Active/Archived/All** tabs, **Type** dropdown, count).
- `docs/designs/partners/no-partners.png` (empty), `filtered-empty.png` (filtered-empty),
  `loading.png` (skeleton), `access-limited.png` (access-limited — **names `partner.view`**).
- `docs/designs/partners/interaction-states.png`, `component-gallery.html` (reference).

## Dependencies

- 09 (gql documents + hooks + permission helpers).

## Scope

- **Route** — new
  `apps/dashboard/src/routes/_app/$workspaceSlug/partners/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}.tsx`,
  mirroring the members route. Set `staticData.workspaceSection: "partners"` +
  `routeShell: { surface: "workspace", title: … }`. **Verify it takes precedence over the existing
  `$.tsx` splat** that currently handles `partners`. Read workspace id/slug from
  `useActiveWorkspace()` (never event context).
- **List + detail container** — `WorkspaceDetailLayout` + `WorkspacePaneTopbar/Body`, container/view
  split mirroring `members-list-view.tsx`. The drawer/detail wiring lands in Task 12; this task adds
  the route shell + list + open/close plumbing.
- **List** via `DataTable` per `partners-list.png`: initial-avatar + name + domain subtitle, **TYPE**
  badge, **PRIMARY CONTACT** (name + role, or muted "No primary contact"), **CONTACTS** count,
  **WEBSITE**, **STATUS** badge, **LAST UPDATED**, row overflow menu. Reuse the existing
  initials-avatar primitive.
- **Search + filters** via `WorkspaceListSearchAndTabs`: text search (name + domain), Active/Archived/
  All status tabs, and the **Type** dropdown → `PartnersFilter.type`. **Query strategy:** fetch with
  `includeArchived: true` + `search` + `type`, then **derive Active/Archived/All counts and filter
  the visible rows client-side** by the selected tab (the list is bounded).
- **States** via `DataTable.EmptyState`/`ErrorState`/`Skeleton`: loading, empty (`no-partners`),
  filtered-empty (`filtered-empty`), error.
- **Access-limited** — when the viewer lacks `partner.view`: **pause queries** and render a **static
  access-limited card** (reuse the read-only/empty pattern from `event-members-view.tsx`; copy names
  the `partner.view` permission). The design's "Request access" button is a **deferred product
  decision — do not build a `requestAccess` flow**; render static guidance only.
- **Nav stays visible** even without `partner.view` (the page-level access-limited state is the
  designed behavior).

## Non-scope

- Create/edit forms (Task 11); detail drawer + tabs (Tasks 12/13); permission/archived/mobile/a11y
  polish (Task 14). No order/portal affordances.

## Implementation Notes

- Compose the verified primitives; no new visual pattern. Route-search state validated +
  `navigate({ search, replace: true })` like the members route.
- Row click routes to the drawer segment (Task 12 owns the drawer body).
- i18n keys only; design-system tokens only.

## Likely Files / Modules

- `apps/dashboard/src/routes/_app/$workspaceSlug/partners/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}.tsx`.
- `apps/dashboard/src/modules/partners/components/{partners-list-page,partners-list-view,partners-list-table,partners-toolbar,partner-access-limited}.tsx`.
- `apps/dashboard/src/modules/partners/lib/{partner-list-filtering,partner-row-model,parse-partner-route}.ts`.

## Acceptance Criteria

- [ ] Route mounted under `…/$workspaceSlug/partners/…`; `workspaceSection:"partners"` +
      `surface:"workspace"`; takes precedence over `$.tsx`; uses `useActiveWorkspace()`.
- [ ] List renders the design columns (avatar, name+domain, type, primary contact, contact count,
      website, status, last-updated, overflow).
- [ ] Search (name + domain) + Active/Archived/All tabs + Type filter work; counts derived
      client-side from an `includeArchived:true` fetch.
- [ ] Loading / empty / filtered-empty / error states render.
- [ ] Access-limited renders a **static** card (no `requestAccess`), queries paused; nav stays
      visible.

## Test Expectations

- [ ] Task 15 dashboard logic: partner-filter helper + route search/filter state; manual/design QA
      for list + states + access-limited.

## Validation

- [ ] `pnpm --filter @runsheet/dashboard typecheck`
- [ ] `pnpm --filter @runsheet/dashboard test -- src/modules/partners`

## Permission / Security Notes

- Lacking `partner.view` → static access-limited + paused queries (not an empty list). Client gating
  is defense-in-depth; the backend enforces access.

## Activity Logging Notes

- None (client-side).

## Handoff Notes

- Task 11 adds create/edit; Task 12 wires the detail drawer into this route's drawer segments.
