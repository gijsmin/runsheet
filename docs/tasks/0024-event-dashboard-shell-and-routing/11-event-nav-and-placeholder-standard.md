# 11. Event nav + placeholder standard + mobile

> **Update (event-sidebar refactor):** the nav is now a **grouped vertical event
> sidebar** (`EventNav` + `EventNavGroup` / `EventNavItem` / `EventNavNestedItem`,
> built from the pure `modules/events/lib/event-nav-items.ts`), not a horizontal
> strip. Current order/grouping: Overview; Attendees; **Resources** (Briefings,
> Templates); **Operations** (Check-in, Activity); **Manage** (Reports,
> Settings). Settings expands to General, Guestlists, Items, and Members when
> the viewer holds the relevant view/manage keys. Activity remains gated by
> `event.activity.view`. The obsolete `members`, `guestlists`, and `items`
> routes redirect to their Settings sub-pages; `orders` keeps its placeholder
> route but leaves the sidebar.
> Mobile reuses the
> shell-level `SidebarProvider`/`SidebarTrigger` (one sheet for the whole event
> sidebar) instead of a nav-local provider. The `UnfinishedRouteState` placeholder
> standard is unchanged.

## Spec Section

[0024 §Permissions](../../specs/0024-event-dashboard-shell-and-routing.md)
(Nav-gating policy), §UI Notes (Nav grouping/order; Mobile; Placeholder
standard).

## Goal

Add the permission-aware event navigation, the stable placeholder child routes
every later event spec mounts into, a documented shared placeholder standard,
and mobile nav behavior.

## Context

Nav-gating template: `apps/dashboard/src/components/.../sidebar-nav.tsx` builds
items conditionally from `workspace.permissions` using pure helpers in
`apps/dashboard/src/lib/permissions.ts` (e.g. `canViewWorkspaceActivity`). There
is **no** `useHasPermission` hook. Mobile uses the shadcn `SidebarTrigger` /
`SidebarProvider` (`className="md:hidden"`). The shared placeholder is
`@/components/routing/unfinished-route-state.tsx` (`UnfinishedRouteState`).

Verified permission catalog (`apps/api/src/core/permissions/permissions.constants.ts`):
`event.view`, `event.update`, `event.archive`, `event.restore`, `event.delete`,
`event.settings.manage`, `event.members.manage`, `event.activity.view` exist.
`guestlist.*` / `attendee.*` / `item.*` / `order.*` / `template.*` / `report.*`
etc. **do not exist yet**.

## Dependencies

- Task 10 (the shell + `useActiveEvent()` exist; nav mounts inside
  `EventShellLayout`).

## Scope

### Nav order + gating

Build the event nav in this order: **Overview · Attendees · Briefings ·
Templates · Check-in · Reports · Activity · Settings**, from
`useActiveEvent().event.permissions`:

- **Settings** — shown if at least one Settings child is visible. General and
  Members follow the existing `event.view` / `event.settings.manage` /
  `event.members.manage` behavior; Guestlists requires `guestlist.view`; Items
  requires `item.view`.
- **Activity** — shown only if the set includes `event.activity.view`.
- **Overview** and every other sidebar section (**Attendees, Templates,
  Briefings, Check-in, Reports**) — shown to any viewer with `event.view` as
  placeholders.
- **Invent no permission keys.** Each owning spec adds its key later (e.g.
  `guestlist.view` in `0026`) and refines that entry's gating then.

Add event-scoped helpers to `apps/dashboard/src/lib/permissions.ts`
(`canManageEventSettings`, `canViewEventActivity`) mirroring the workspace
helpers; gate from `event.permissions`.

### Placeholder child routes

- Add stable child routes under `events/$eventSlug/<section>/` for the eight
  non-gated sections (`guestlists`, `attendees`, `items`, `orders`, `templates`,
  `briefings`, `check-in`, `reports`) — each an `index.tsx` rendering the shared
  placeholder. Add `activity` and `settings` placeholder routes too (rendered/
  navigable per gating). Overview is the existing `index.tsx` from Task 10.
- Routes consume `useActiveEvent()`; no data fetching beyond the shell.

### Placeholder standard

- Document the shared placeholder: reuse `UnfinishedRouteState` (or a thin
  `EventSectionPlaceholder` wrapper with **stable props** — section title/eyebrow
  + back affordance) so later specs replace one component cleanly. Record its
  location and prop contract (in the component doc comment and referenced from
  the spec's "Placeholder standard").

### Mobile

- Event nav collapses to the existing shadcn `SidebarTrigger` pattern (no new
  design-system control, per Task 01 decision). Reuse `SidebarProvider`/
  `SidebarTrigger`; no custom mobile layer.

## Non-scope

- Real section content (each owning spec: 0025/0026/0027/0028 and later domains).
- New permission keys or refined gating for not-yet-shipped sections.
- Real overview metrics.

## Implementation Notes

- Keep nav item construction pure and data-driven so 0026 can flip Guestlists
  from "always shown to `event.view`" to "gated by `guestlist.view`" with a
  one-line change.
- Active-section highlighting can reuse the route-shell `workspaceSection`/active
  match pattern used by the workspace sidebar.
- Ensure the nav reads `event.permissions` (event-scoped union from the API),
  **not** `workspace.permissions`.

## Likely Files / Modules

- `apps/dashboard/src/modules/events/components/event-shell-nav.tsx` (new)
- `apps/dashboard/src/lib/permissions.ts` (`canManageEventSettings`,
  `canViewEventActivity`)
- `apps/dashboard/src/routes/_app/$workspaceSlug/events/$eventSlug/<section>/index.tsx`
  (new placeholder routes ×10)
- `@/components/routing/unfinished-route-state.tsx` (reused; or a thin
  `event-section-placeholder.tsx` wrapper)
- `apps/dashboard/src/routeTree.gen.ts` (regenerated)

## Acceptance Criteria

- Nav renders in the documented order.
- Settings appears only with `event.settings.manage`/`event.members.manage`;
  Activity only with `event.activity.view`; all other sections appear for any
  `event.view` holder; no invented keys are referenced.
- Each section route renders the shared placeholder and is reachable from the
  nav; Overview stays a minimal placeholder.
- Mobile nav toggles via the shadcn `SidebarTrigger` (visible `<md`, hidden
  `≥md`).
- The placeholder standard (component + stable props + location) is documented.

## Test Expectations

- If gating logic is extracted into pure helpers (`canManageEventSettings`,
  `canViewEventActivity`), add `*.test.ts` for them (Task 12). No JSX/render
  tests.
- Manual QA (Task 12): nav order, gating by permission set, placeholders render,
  mobile toggle.

## Permission / Security Notes

- Nav visibility is **convenience only**; backend enforcement is authoritative
  for every section when it ships. Gating uses only existing keys; future
  sections are visible-as-placeholder, not permission-bypassing (they render no
  real data).

## Activity Logging Notes

- N/A.

## Handoff Notes

- 0028 replaces the Overview/lifecycle affordances; 0025 fills Settings (gating
  already wired); 0026 fills Settings → Guestlists and gates it with
  `guestlist.view`; 0027 fills Settings → Items and gates it with `item.view`.
  Each later spec swaps its placeholder route for real content.
