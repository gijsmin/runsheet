# 07. `eventBySlug` query + `Event.slug` output field

## Spec Section

[0024 §API or Handler Changes](../../specs/0024-event-dashboard-shell-and-routing.md)
(`eventBySlug` resolver, SDL), §Permissions, §Validation Rules (not-found-safe),
§Security acceptance criteria.

## Goal

Expose the non-null `Event.slug` output field and add the not-found-safe
`eventBySlug(workspaceSlug, eventSlug)` query that the dashboard shell resolves
against. This ships only after every row is guaranteed to have a slug
(Task 06).

## Context

Mirror `apps/api/src/modules/workspaces/queries/workspace-by-slug.ts`:
`requireAuth` → repo lookup → `null` if missing/deactivated → a **non-throwing**
permission check (`permissions.has("workspace.view")`) → `null` if absent →
mapper. The existing `event` query (`queries/event.ts`) uses
`requireEventPermission` which **throws `FORBIDDEN`** — that is correct for a
direct-id lookup but **wrong for `eventBySlug`**, which must return `null` so
missing/forbidden/soft-deleted are indistinguishable. So `eventBySlug` resolves
the event permission union without throwing.

`Event.slug: String!` is non-null; the mapper (`toEventParent` /
`EventParent` in `apps/api/src/modules/events/mapper.ts`) must include `slug`
from the row — safe now that Migration B guarantees a value on every row.
Resolvers are one-per-file and registered through
`apps/api/src/modules/events/resolvers.ts` → `apps/api/src/modules/resolvers.ts`.

## Dependencies

- Task 03 (`findNonDeletedByWorkspaceAndSlug`).
- Task 06 (`slug` is `NOT NULL`, so a non-null GraphQL field cannot violate).

## Scope

### SDL + codegen

- In `apps/api/schema/event.schema.graphql`: add `slug: String!` to `type Event`
  and the query
  `eventBySlug(workspaceSlug: String!, eventSlug: String!): Event`.
- Run `pnpm codegen`; commit regenerated `apps/api/generated/*`.

### Mapper

- Update `toEventParent` (`apps/api/src/modules/events/mapper.ts`) to carry
  `slug` from the row, so **all** event-returning resolvers (`event`, `events`,
  `eventBySlug`, mutation returns) expose it.

### Resolver (`apps/api/src/modules/events/queries/event-by-slug.ts`, new)

1. `requireAuth(ctx)`.
2. Resolve the workspace by `workspaceSlug` via `ctx.repos.workspaces.findBySlug`;
   return `null` if missing or deactivated.
3. `ctx.repos.events.findNonDeletedByWorkspaceAndSlug({ workspaceId, slug:
   eventSlug })`; return `null` if missing or soft-deleted.
4. Resolve the event permission **union non-throwingly** and return `null`
   unless it includes `event.view`. Implement by extracting/reusing the
   non-throwing core that `requireEventPermission` wraps (e.g. the
   `event-permission-union` / `load-event-membership-permissions` helpers) into
   a `resolveEventPermissions(ctx, { workspaceId, eventId })` returning a set,
   then `if (!perms.has("event.view")) return null;`. Do **not** call the
   throwing `requireEventPermission` here.
5. Map via `toEventParent(row, deriveScheduleState(...))`.
- Register the resolver in `modules/events/resolvers.ts`.

## Non-scope

- Any dashboard work (Task 08+).
- Changing how the direct-id `event` query enforces permissions (it may keep
  throwing `FORBIDDEN`).
- Mutations (still take the UUID; unchanged here).

## Implementation Notes

- If a shared non-throwing permission resolver is extracted, keep
  `requireEventPermission`'s throwing behavior intact for existing callers
  (`update-event.ts`, etc.) — it can be refactored to call the new core then
  throw, with no behavior change.
- `eventBySlug` **never throws** for authorization/existence; it only ever
  throws on `requireAuth` (unauthenticated) like `workspace-by-slug.ts`.
- Same slug in two different workspaces resolves to the correct event because
  the lookup is `(workspace_id, slug)`-scoped.

## Likely Files / Modules

- `apps/api/schema/event.schema.graphql`
- `apps/api/src/modules/events/mapper.ts` (add `slug`)
- `apps/api/src/modules/events/queries/event-by-slug.ts` (new)
- `apps/api/src/modules/events/resolvers.ts` (register)
- Possibly `apps/api/src/modules/events/helpers/permissions.ts` /
  `event-permission-union.ts` (extract non-throwing core)
- `apps/api/generated/*` (regenerated)
- `apps/api/src/modules/events/queries/event-by-slug.integration.test.ts` (new)

## Acceptance Criteria

- `Event.slug` is present and non-null on all event-returning queries/mutations.
- `eventBySlug` returns the event for a permitted viewer.
- `eventBySlug` returns `null` — indistinguishably — for: a missing slug, a slug
  the viewer lacks `event.view` for, and a soft-deleted event.
- `eventBySlug` resolves the correct event when the same slug exists in two
  workspaces; it never returns an event from another workspace.
- `eventBySlug` never throws for forbidden/missing/soft-deleted (only
  `requireAuth` may throw `UNAUTHENTICATED`).

## Test Expectations

- Integration (`event-by-slug.integration.test.ts`): allowed; missing; forbidden
  (no `event.view`); soft-deleted — all `null` for the latter three; same slug
  in two workspaces resolves correctly; cross-workspace no-leak (a slug existing
  only in workspace B returns `null` when queried under workspace A).

## Permission / Security Notes

- Enforces `event.view` server-side via the non-throwing union check.
- Missing / forbidden / soft-deleted are **indistinguishable** (`null`), so the
  query never leaks event existence.
- Slug is public, never an authorization input. No raw GraphQL variables /
  tokens / cookies logged.

## Activity Logging Notes

- Read-only query; no activity rows.

## Handoff Notes

- Task 08 adds the dashboard `EventBySlugQuery` document + hook against this
  field/query for the slug route shell.
