# 09. Route migration `$eventId` → `$eventSlug`

> **Update (implementation deviation):** the shipped implementation does **not**
> redirect old UUID-shaped event URLs. UUID-like segments are treated like any
> missing slug and render the single not-found-safe state. Internal links use
> event slugs, and `events/new` remains a static placeholder route.

## Spec Section

[0024 §UI Notes](../../specs/0024-event-dashboard-shell-and-routing.md)
(Route tree), §Security acceptance criteria.

## Goal

Replace the UUID event-detail route with a slug route tree, repoint event-list
links to slugs, and preserve the `events/new` create entry point as a static
placeholder.

## Context

Today: `apps/dashboard/src/routes/_app/$workspaceSlug/events/$eventId.tsx`
(loader special-cases `eventId === "new"` as a create placeholder) and
`events/index.tsx` (list). Links to `events/$eventId` exist in
`events-index-page.tsx:68` (row), `events-index-page.tsx:142` (create button,
`eventId: "new"`), and `events-empty-state.tsx:41` (empty-state CTA,
`eventId: "new"`). File-based routing with `autoCodeSplitting`;
`src/routeTree.gen.ts` is generated/committed and never hand-edited. The repo
already uses directory layouts with `route.tsx` + `<Outlet/>` (e.g.
`_app/$workspaceSlug/route.tsx`).

`$eventId.tsx` and `$eventSlug/` cannot coexist on the same path segment, so
`$eventId.tsx` is removed. UUID-shaped segments now fall through the normal
slug lookup and render the not-found-safe state when no matching event slug
exists.

## Dependencies

- Task 08 (`useEventBySlugQuery`/`EventBySlugQuery`).

## Scope

### Route tree

- **Remove** `events/$eventId.tsx`.
- **Add** `events/$eventSlug/route.tsx` (layout; shell built in Task 10) and
  `events/$eventSlug/index.tsx` (Overview placeholder). Child section routes are
  added in Task 11.
- **Add** a static `events/new.tsx` placeholder rendering the existing
  `UnfinishedRouteState` create variant (preserving today's behavior). The
  static `new` segment wins routing precedence over `$eventSlug`, and `new` is a
  reserved slug — so `events/new` **never** enters the slug lookup fallback.
- Let `routeTree.gen.ts` regenerate (dev server / route generation); do not edit
  it by hand.

### Link repointing

- `events-index-page.tsx:68` (row) → `to: "/$workspaceSlug/events/$eventSlug"`,
  `params: { workspaceSlug, eventSlug: event.slug }` (the list query must select
  `slug` — update `use-events-index-query`/its document accordingly).
- `events-index-page.tsx:142` + `events-empty-state.tsx:41` (create) → keep
  pointing at the create entry point, now `to: "/$workspaceSlug/events/new"`.

### Not-found-safe slug lookup

- Route loading always uses `eventBySlug(workspaceSlug, eventSlug)`.
- Missing, forbidden, soft-deleted, and UUID-shaped segments with no matching
  slug all render `RouteNotFoundState`.
- Only genuine transport/unexpected errors render `RouteErrorState`; access and
  existence failures stay indistinguishable.

## Non-scope

- The shell layout, archived banner, `EventProvider` (Task 10).
- Nav + child placeholder routes for the ten sections (Task 11).
- Real create UI (`0028`) — `events/new` stays a placeholder.

## Implementation Notes

- Distinguish "access/existence failure" from "transport error" by inspecting
  the mapped app error code (`FORBIDDEN`/`NOT_FOUND` → not-found-safe; network/
  unknown → error state). Reuse `coerceAppError` / `getSafeAppErrorMessageKey`
  from `@/lib/app-error`.
- `events/new` is handled exclusively by the static route; assert in QA it never
  triggers the event shell slug lookup.

## Likely Files / Modules

- `apps/dashboard/src/routes/_app/$workspaceSlug/events/$eventId.tsx` (removed)
- `apps/dashboard/src/routes/_app/$workspaceSlug/events/$eventSlug/route.tsx`
  (new; shell in Task 10)
- `apps/dashboard/src/routes/_app/$workspaceSlug/events/$eventSlug/index.tsx`
  (new)
- `apps/dashboard/src/routes/_app/$workspaceSlug/events/new.tsx` (new,
  placeholder)
- `apps/dashboard/src/modules/events/lib/event-slug-route.ts` (transport-error
  classification helper)
- `apps/dashboard/src/modules/events/components/events-index-page.tsx`,
  `events-empty-state.tsx` (link repointing)
- `apps/dashboard/src/modules/events/api/use-events-index-query.ts` +
  its document (select `slug`)
- `apps/dashboard/src/routeTree.gen.ts` (regenerated, not hand-edited)

## Acceptance Criteria

- Event-list rows link to `/$workspaceSlug/events/$eventSlug` using `event.slug`.
- A UUID-shaped segment renders the **same** not-found-safe state as a missing
  slug — not an error page, and never revealing whether that UUID exists.
- `events/new` renders the static create placeholder and never enters the
  UUID/slug fallback.
- No remaining references to the `$eventId` route.

## Test Expectations

- `event-slug-route.test.ts` (Task 12) covers transport-error classification.
- Manual QA (Task 12 checklist) covers UUID-shaped not-found-safe behavior and
  `events/new`.
- No JSX/render tests (dashboard convention).

## Permission / Security Notes

- The slug is public and never authorization. UUID-shaped segments are not
  resolved by id in the dashboard; they are indistinguishable from missing slugs.
- No raw variables/UUIDs/tokens logged.

## Activity Logging Notes

- N/A (routing only).

## Rollback / Cleanup Notes

- Rollback removes the `$eventSlug` tree and restores `$eventId.tsx`; because
  links would also revert, do not partially roll back.

## Handoff Notes

- Task 10 turns `$eventSlug/route.tsx` into the real shell (states + archived
  banner + `EventProvider`); Task 11 adds the nav and child placeholder routes.
