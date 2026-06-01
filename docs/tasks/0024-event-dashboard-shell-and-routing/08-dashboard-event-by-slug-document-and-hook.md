# 08. Dashboard `eventBySlug` document + hook

## Spec Section

[0024 §UI Notes](../../specs/0024-event-dashboard-shell-and-routing.md)
(Loader/query ownership & route context).

## Goal

Add the gql.tada `EventBySlugQuery` document and a `useEventBySlugQuery` hook the
event shell consumes. No components, routes, fallback id lookup, or UI yet.

## Context

Dashboard data-loading pattern (from `_app/$workspaceSlug/route.tsx` +
`modules/workspaces/api/use-workspace-by-slug.ts`): a `loadX` loader calls
`urqlClient.query(Doc, vars).toPromise()` (no hooks), and a `useX` hook calls
urql `useQuery` inside React; documents live in `src/graphql/queries/*` (built
with `graphql()` from `@/lib/graphql`) and are **only** imported through module
API hooks, never directly into components. Existing direct-id event reads may
remain for non-shell callers, but the 0024 event shell resolves by slug only.

## Dependencies

- Task 07 (`eventBySlug` query + `Event.slug` exist in the API schema; codegen
  ran, so the dashboard schema introspection/types include them).

## Scope

### Document — `apps/dashboard/src/graphql/queries/event-by-slug.ts`

- `EventBySlugQuery($workspaceSlug: String!, $eventSlug: String!)` selecting the
  fields the shell + nav need: `id`, `slug`, `name`, `status`, `scheduleState`,
  `permissions`, `dates { id startsAt endsAt name isShowDay }`, and the
  header/image fields used by the shell (`image { ...FileFields }` via the
  existing file fragment, if the header renders it). Keep the selection minimal
  but sufficient for `EventRouteContext` (Task 10).

### Hook — `apps/dashboard/src/modules/events/api/use-event-by-slug-query.ts`

- `useEventBySlugQuery({ workspaceSlug, eventSlug, pause? })` wrapping urql
  `useQuery` (mirror `useWorkspaceBySlug`, incl. the optional `pause`).
- Optional: `loadEventBySlug({ workspaceSlug, eventSlug })` loader mirroring
  `loadWorkspaceBySlug` (`urqlClient.query(...).toPromise()`) if Task 10 wants a
  loader prefetch. Keep loader and hook in the module `api/` boundary.

## Non-scope

- Routes, the shell, context provider, nav (Tasks 09–11).
- Importing documents directly into components.
- Extending or using the direct-id event document for an old-UUID redirect.

## Implementation Notes

- Export an `ActiveEvent` type alias from the hook/context layer in Task 10 via
  `NonNullable<ResultOf<typeof EventBySlugQuery>["eventBySlug"]>`; this task only
  needs the document + hook to exist and typecheck.
- Run `pnpm codegen` on the dashboard side if the project regenerates gql.tada
  types as part of codegen; ensure `codegen:check` is clean.

## Likely Files / Modules

- `apps/dashboard/src/graphql/queries/event-by-slug.ts` (new)
- `apps/dashboard/src/modules/events/api/use-event-by-slug-query.ts` (new;
  optional `loadEventBySlug`)

## Acceptance Criteria

- `EventBySlugQuery` typechecks and selects every field `EventRouteContext`
  needs (id/slug/name/status/scheduleState/dates/permissions + header fields).
- `useEventBySlugQuery` mirrors `useWorkspaceBySlug` (variables + optional
  `pause`).
- No component imports a raw document; all access is via the hook.
- `pnpm codegen:check` clean (no gql.tada drift).

## Test Expectations

- No unit tests (documents/hooks are thin wrappers; dashboard convention
  forbids render tests). Type-level correctness is validated by `pnpm typecheck`
  + `codegen:check`.

## Permission / Security Notes

- `permissions` is selected for **nav-gating convenience only**; backend remains
  authoritative. No tokens/cookies/variables logged.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 09 routes to `$eventSlug` and treats UUID-shaped segments through the
  same not-found-safe slug lookup. Task 10 builds the shell on
  `useEventBySlugQuery` and derives `ActiveEvent` from `EventBySlugQuery`.
