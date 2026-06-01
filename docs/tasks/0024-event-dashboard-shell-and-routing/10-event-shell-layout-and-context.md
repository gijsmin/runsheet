# 10. Event shell layout + `EventProvider` context

> **Update (event-sidebar refactor):** the shell was refactored from a top
> header + horizontal section strip into an **event-scoped sidebar** that replaces
> the workspace sidebar inside event routes (see the spec's §Implementation
> Deviations). `route.tsx` now keeps only `EventProvider` + the archived banner +
> `<Outlet/>`; the `EventShellLayout` / `EventShellHeader` wrappers below are
> removed. The event name/image moved into the sidebar's `EventSwitcher`. The
> `EventProvider` contract, loading/error/not-found-safe/archived states, and
> "child routes never refetch the base event" rules are unchanged. The sidebar
> swap (incl. the loading skeleton) is owned by `DashboardLayoutFrame` via
> `staticData.routeShell.sidebar: "event"` + `resolveSidebar`, which reads the
> event from this route's loader data.

## Spec Section

[0024 §UI Notes](../../specs/0024-event-dashboard-shell-and-routing.md)
(Loader/query ownership & route context; States; archived banner), §Goals.

## Goal

Turn `events/$eventSlug/route.tsx` into the real event shell: resolve the event
by slug, render loading/error/not-found-safe/archived states, and expose the
canonical event (UUID + nav permissions) to child routes via an `EventProvider`
React context. No edit/create UI.

## Context

Mirror the workspace shell exactly (`_app/$workspaceSlug/route.tsx` +
`modules/workspaces/context/workspace-context.tsx`):

- The route **component** runs the urql `useQuery` hook
  (`useEventBySlugQuery`), handles states, and wraps children in a context
  provider; an optional loader prefetch uses `urqlClient.query(...).toPromise()`.
- `useActiveWorkspace()` / `WorkspaceProvider` is the template for
  `useActiveEvent()` / `EventProvider`.
- State components: `RoutePendingState`, `RouteErrorState`, `RouteNotFoundState`
  from `@/components/routing/*`. Shell metadata (title/breadcrumbs) via
  `@/components/shell/route-shell/resolver` + `staticData.workspaceSection`.
- Archived/read-only banners use `@runsheet/ui` `AlertMessage` (tone="warning")
  (precedent: `over-limit-banner.tsx`).

## Dependencies

- Task 08 (`useEventBySlugQuery`, `EventBySlugQuery`).
- Task 09 (the `$eventSlug` route and not-found-safe UUID-shaped segment
  behavior exist).

## Scope

### `EventProvider` + `useActiveEvent()` (`modules/events/context/event-context.tsx`, new)

- Mirror `workspace-context.tsx`. Export
  `type ActiveEvent = NonNullable<ResultOf<typeof EventBySlugQuery>["eventBySlug"]>`
  and a typed `useActiveEvent()` that throws if used outside the provider.
- The exposed contract (the spec's `EventRouteContext`):
  - `event.id` — **canonical UUID** used by all child queries/mutations.
  - `event.slug`, `event.name`, `event.status`, `event.scheduleState`,
    `event.dates`, `event.permissions` (event permission keys for nav gating).
  - `workspaceSlug` (from route params) for building child links.

### Shell layout (`events/$eventSlug/route.tsx`)

- In the component, call `useEventBySlugQuery({ workspaceSlug, eventSlug })`:
  - **fetching & no data** → `RoutePendingState` (skeleton).
  - **transport/unexpected error** → `RouteErrorState` (with retry via
    `router.invalidate()`).
  - **`eventBySlug == null`** (missing / forbidden / soft-deleted) → single
    shared `RouteNotFoundState`. No distinct forbidden page.
  - otherwise → render the shell.
- Shell renders header (event name + optional image), breadcrumb
  (workspace → Events → event name) and page title via the route-shell resolver
  (`staticData.workspaceSection: "events"`, `routeShell.title`/`breadcrumbs`
  reading event shell data — mirror the removed `$eventId.tsx`'s `eventTitle` /
  `eventBreadcrumbs`).
- **Archived** (`status === "ARCHIVED"`): render a read-only banner
  (`AlertMessage` tone="warning"); mutating affordances are hidden/disabled
  (there are none in `0024`, but the banner + a context flag set the convention).
- Wrap children: `<EventProvider event={event} workspaceSlug={workspaceSlug}>
  <EventShellLayout> … <Outlet/> </EventShellLayout></EventProvider>`.
- `events/$eventSlug/index.tsx` (Overview) consumes `useActiveEvent()` and
  renders a **minimal** placeholder (no counts/charts).

## Non-scope

- The nav itself + child placeholder routes (Task 11).
- Any edit/create/settings UI (0025/0028).
- Real overview metrics.

## Implementation Notes

- Child routes must read the event from `useActiveEvent()` and **never refetch**
  the base event.
- Keep the layout split per `apps/dashboard/CLAUDE.md`: a small container
  (`route.tsx`) owning fetching/states; header/nav extracted into
  `modules/events/components/event-shell-*.tsx`.
- A generic access-denied state may be used **inside** the loaded shell when a
  future child route lacks a specific permission (existence is already known
  then) — but the slug lookup itself has no forbidden page.
- Reuse `extractAppError` / `getSafeAppErrorMessageKey` for the error state, as
  the workspace route does.

## Likely Files / Modules

- `apps/dashboard/src/routes/_app/$workspaceSlug/events/$eventSlug/route.tsx`
- `apps/dashboard/src/routes/_app/$workspaceSlug/events/$eventSlug/index.tsx`
- `apps/dashboard/src/modules/events/context/event-context.tsx` (new)
- `apps/dashboard/src/modules/events/components/event-shell-*.tsx`
  (header/breadcrumb pieces, new)
- `@/components/routing/{route-pending-state,route-error-state,route-not-found-state}`
  (reused)
- `@/components/shell/route-shell/resolver` (event shell metadata, reused)

## Acceptance Criteria

- The shell shows a skeleton while fetching, an error state on transport errors,
  and a single not-found-safe state when `eventBySlug` is `null` (missing /
  forbidden / soft-deleted — indistinguishable).
- An archived event renders the shell with a visible read-only banner.
- `useActiveEvent()` exposes the canonical `event.id` (UUID) plus
  slug/name/status/scheduleState/dates/permissions and `workspaceSlug`; it
  throws outside the provider.
- The Overview child renders a minimal placeholder via `useActiveEvent()` and
  does not refetch the base event.
- Breadcrumb/title read from the route-shell resolver (workspace → Events →
  event name).

## Test Expectations

- No JSX/render tests (dashboard convention). Any pure helper extracted (e.g. an
  `isArchived(status)` or shell-data mapper) gets a `*.test.ts` in Task 12.
- Behavior validated via the Task 12 manual QA checklist + `pnpm typecheck`.

## Permission / Security Notes

- `event.permissions` drives nav gating only (convenience); backend stays
  authoritative. No distinct forbidden page for the slug lookup; missing /
  forbidden / soft-deleted are indistinguishable.
- No tokens/cookies/variables logged.

## Activity Logging Notes

- N/A (read-only shell).

## Handoff Notes

- Task 11 mounts the nav inside `EventShellLayout` and adds the placeholder
  child routes that consume `useActiveEvent()`.
