# Workspace Activity Feed

## Status

shipped

## Audit notes (2026-05-21)

- Final status: `shipped`.
- Evidence: `WorkspaceActivityFilterInput` and `workspaceActivity`
  root query in `apps/api/schema/activity.schema.graphql`; resolver
  [apps/api/src/modules/activity/queries/workspace-activity.ts](../../apps/api/src/modules/activity/queries/workspace-activity.ts)
  wired through `apps/api/src/modules/activity/module.ts`; backend
  integration test `workspace-activity.integration.test.ts`; cursor
  + access + query helpers under `…/activity/helpers/` with unit
  tests; dashboard route
  `apps/dashboard/src/routes/_app/$workspaceSlug/activity.tsx`;
  activity feed components and helpers under
  [apps/dashboard/src/modules/workspaces/activity/](../../apps/dashboard/src/modules/workspaces/activity)
  with tests `activity-feed.test.ts`, `activity-grouping.test.ts`,
  `activity-search.test.ts`, `activity-type-display.test.ts`;
  sidebar nav gated by `canViewWorkspaceActivity`; i18n namespace
  `workspaceActivity.*` populated in `packages/i18n/src/locales/en/`.
- Remaining gaps: none material.

## Context

[0001-core-foundation.md](0001-core-foundation.md) introduced the
`activity_log` table and the canonical `recordActivity` helper at
`apps/api/src/core/activity/record.ts`. Every workspace-level mutation
already writes activity rows: workspace updates, member invites and
removals, role changes, role mutations (`role.created`, `role.updated`,
`role.permissions_changed`, `role.deleted`, `role.restored`), event
creation, event date changes, event membership grants and revocations,
and file activity for workspace and event-scoped files.

The product principle "Auditability" is documented across the product
docs and domain docs; today there is **no GraphQL surface and no UI for
viewing the workspace's activity feed**. Only the per-member activity
tab (introduced by
[0006-workspace-members-and-invitations.md](0006-workspace-members-and-invitations.md))
exposes activity, and it is scoped to a single membership row.

`apps/api/schema/activity.schema.graphql` exposes the
`ActivityLogEntry`, `ActivityConnection`, and `ActivityEdge` types and
the matching field resolvers (`apps/api/src/modules/activity/`), but
exposes no Query root field that returns a workspace-scoped
connection.

This spec adds the workspace-level activity surface so an Owner / Admin
/ Viewer can see "what changed in the workspace, when, and by whom",
filtered to only the workspace-scoped rows (per
[docs/domains/activity.md §Workspace Boundary](../domains/activity.md)).
Event-scoped activity remains owned by event dashboards and is filtered
out of this surface by default; we expose an opt-in toggle for inclusion
when the user holds the relevant event-activity permissions across the
events they can see.

Affected personas: Owner, Admin, and any custom role with `activity.view`.
Other workspace roles do not see the surface. External partner contacts
must not reach this surface.

## Goals

- Add a `workspaceActivity` connection-style root query that returns
  workspace-scoped activity rows (default), with cursor-based
  pagination, deterministic newest-first ordering, and a stable
  cursor.
- Surface the connection at `/:workspaceSlug/activity` in the dashboard
  with grouped Today / Yesterday / Earlier headers reusing the helpers
  introduced by 0006's member activity tab.
- Provide filters for actor, activity type (multi-select), and a time
  range (since / until).
- Add a side navigation entry to the workspace shell ("Activity") visible
  when the viewer holds `activity.view`.
- Preserve the existing per-member activity tab and per-record activity
  views; do not duplicate them.
- Define how event-scoped activity rows are excluded by default and how
  the optional "Include event activity" toggle changes the behavior.
- Define backend tests, dashboard pure-helper tests, and a manual
  preview checklist.
- Provide locale strings under a new `workspaceActivity.*` namespace.

## Non-Goals / Out of Scope

- **Per-event activity feed.** Owned by future event dashboard specs.
  Event-scoped rows are filtered out of the workspace feed by default.
- **Activity export (CSV / PDF).** Tracked separately under future
  reporting work
  ([docs/domains/reports.md](../domains/reports.md)). MVP exposes the
  read surface only.
- **Activity notifications / digests.** Future.
- **Per-row comments or discussion.** Future, listed in
  [docs/domains/activity.md §Open Questions](../domains/activity.md).
- **Editing or hard-deleting activity rows.** Per the activity domain
  doc, activity is append-only.
- **Sensitive metadata redaction at read time.** The write-time
  denylist in `core/activity/record.ts` is already authoritative; the
  resolver projects metadata as stored. If a future read-time filter is
  added (defense-in-depth against historical rows), it must come from
  the same canonical denylist source.
- **Cross-workspace activity views.** Each workspace's feed is scoped
  to its own rows. Workspace isolation is preserved.
- **A new permission key.** The existing `activity.view` permission
  (already in the catalog,
  [0001-core-foundation.md §Permission catalog](0001-core-foundation.md))
  gates the surface.

## Product Docs Consulted

- [docs/README.md](../README.md)
- [docs/product/mvp.md](../product/mvp.md) §Activity History
- [docs/product/vision.md](../product/vision.md) §Auditability
- [docs/product/core-flows.md](../product/core-flows.md) §Flow 15:
  Activity Review

## Domain Docs Consulted

- [docs/domains/activity.md](../domains/activity.md) — entire doc; this
  spec's read surface follows its canonical activity types, metadata
  shapes, and security rules
- [docs/domains/workspaces.md](../domains/workspaces.md) §Activity History
- [docs/domains/users-roles-and-permissions.md](../domains/users-roles-and-permissions.md)
  §Activity Log
- [docs/ai/CONVENTIONS.md](../ai/CONVENTIONS.md)
- [docs/dev/operating-manual.md](../dev/operating-manual.md) §4, §5, §9

## Decisions Applied

- **Single root query.** Add `workspaceActivity(workspaceId, filter,
  first, after): ActivityConnection!`. Reuses the existing
  `ActivityConnection` / `ActivityEdge` / `ActivityLogEntry` types
  defined in `apps/api/schema/activity.schema.graphql`.
- **Default filter excludes event-scoped rows.** The default behavior
  returns rows where `event_id IS NULL`. Event-scoped activity belongs
  in event dashboards and is opt-in here.
- **Opt-in "Include event activity" toggle.** When the caller flips the
  toggle, the resolver returns rows where `event_id IS NULL` **plus**
  event-scoped rows whose target event the caller can read activity for
  (i.e. the union of the workspace role's permissions and event
  memberships includes `event.activity.view` for that event). This
  preserves per-event access control: a Check-in Staff member cannot
  see activity for events they cannot access just by toggling the
  setting.
- **Cursor-based pagination.** Cursor is opaque base64 of
  `{ createdAt, id }` to handle ties on `created_at`. Newest-first
  ordering. Default page size 25; max 100.
- **Filters.**
  - `actorUserId`: optional list of user IDs; matches
    `activity_log.actor_user_id`.
  - `types`: optional list of activity-type strings (literal match).
  - `since`: optional `DateTime`; rows with
    `created_at >= since` (inclusive lower bound).
  - `until`: optional `DateTime`; rows with `created_at < until`
    (exclusive upper bound) to allow stable pagination boundaries.
  - `includeEventScoped`: optional boolean; default `false`.
- **Permission.** `activity.view` (workspace-scoped). Owner and Admin
  already carry it (per 0001). Other roles may include it via custom
  workspace roles.
- **No mutation surface.** Activity is append-only; this spec adds
  reads only.
- **Reuse 0006's grouping and rendering helpers.** The dashboard's
  member-activity tab already exposes a
  `groupActivityByPeriod(rows, now)` helper and per-type icon/label
  maps. Promote those helpers from
  `apps/dashboard/src/modules/workspaces/members/lib/` to a workspace-
  shared module
  (`apps/dashboard/src/modules/workspaces/activity/lib/`) and re-use
  from both surfaces.
- **i18n keys under the new `workspaceActivity.*` namespace** for the
  page; per-type labels reuse the strings already present under
  `members.detail.activity.*` and are promoted to
  `activity.*` if necessary.

## Data Model Changes

None. The existing `activity_log` table is sufficient. The cursor is
derived at read time.

A small repository helper is added (not a schema change):
`repos.activityLog.listWorkspaceFeed({ workspaceId, filter, cursor, limit })`.

## API or Handler Changes

### SDL additions

```graphql
input WorkspaceActivityFilterInput {
  actorUserIds: [ID!]
  types: [String!]
  since: DateTime
  until: DateTime
  includeEventScoped: Boolean
}

extend type Query {
  workspaceActivity(
    workspaceId: ID!
    filter: WorkspaceActivityFilterInput
    first: Int
    after: String
  ): ActivityConnection!
}
```

After editing SDL, run `pnpm codegen`.

`ActivityConnection`, `ActivityEdge`, and `ActivityLogEntry` are reused
unchanged from `apps/api/schema/activity.schema.graphql`. The resolver
maps `activity_log` rows through the existing
`apps/api/src/modules/activity/mapper.ts`.

### Resolver behavior

`workspaceActivity`:

1. `requireAuth(ctx)`.
2. `requireWorkspacePermission(ctx, workspaceId, "activity.view")`.
3. Parse the cursor: `null` for first page, otherwise decode
   `{ createdAt, id }` from the base64 string.
4. Build a SQL query against `activity_log`:
   - Scope to `workspace_id = workspaceId`.
   - When `includeEventScoped` is `false` (default), filter
     `event_id IS NULL`.
   - When `includeEventScoped` is `true`, expand the filter to:
     ```
     event_id IS NULL OR event_id = ANY($accessibleEventIds)
     ```
     where `accessibleEventIds` is the set of event IDs in the
     workspace for which the caller's union of workspace role
     permissions and event memberships includes `event.activity.view`.
     If the caller's workspace role already carries `event.activity.view`
     (e.g. Owner, Admin), the filter collapses to "every event in the
     workspace" and we omit the `event_id IS NULL` branch by simplifying
     to `workspace_id = workspaceId`.
   - Apply filter fields:
     - `actor_user_id IN ($actorUserIds)` when supplied.
     - `type IN ($types)` when supplied.
     - `created_at >= $since` when supplied.
     - `created_at < $until` when supplied.
   - When a cursor is supplied, apply
     `(created_at, id) < (cursorCreatedAt, cursorId)` ordering tie-break.
5. Order `created_at DESC, id DESC`. Limit to `first + 1` to compute
   `hasNextPage`.
6. Map rows through the existing activity mapper. Compute `pageInfo.cursor`
   from the trailing row's `{ createdAt, id }`.
7. Compute `totalCount` only when the cursor is null (first page). For
   subsequent pages, return the previously cached total or omit by
   convention — to avoid expensive re-counts on each page. The dashboard
   uses `hasNextPage` for the "Load more" button rather than the total.

### Workspace shell navigation

The workspace sidebar (see
[0002-dashboard-shell-and-workspace-navigation.md](0002-dashboard-shell-and-workspace-navigation.md)
and the current `dashboard-sidebar.tsx`) gains an "Activity" entry
visible when the viewer's workspace role includes `activity.view`. The
shell already supports permission-aware visibility via the
`permissions` payload returned by `Query.workspace`.

### Dashboard GraphQL documents

Under `apps/dashboard/src/graphql/`:

- `queries/workspace-activity.ts` — the new connection query plus the
  filter inputs.
- A small `fragments/workspace-activity-row.ts` if the rendered rows
  share a fragment.

Hooks live under `apps/dashboard/src/modules/workspaces/activity/api/`.

### Promoted helpers

Move the following from
`apps/dashboard/src/modules/workspaces/members/lib/` to
`apps/dashboard/src/modules/workspaces/activity/lib/`, keeping a re-
export shim in the members module:

- `groupActivityByPeriod(rows, now)` — Today / Yesterday / Earlier
  buckets.
- `formatActivityRow(row)` — composes the canonical summary text from
  `activity_log.summary` and the action type icon.
- `activityTypeLabel(type)` — per-type display label. The label map
  must include entries for the activity types introduced by
  [0014-member-self-leave-and-ownership-transfer.md](0014-member-self-leave-and-ownership-transfer.md)
  (`workspace.member_left` → "Left the workspace";
  `workspace.ownership_transferred` → "Transferred workspace
  ownership"). The strings live under
  `members.activity.workspaceMemberLeft` and
  `members.activity.workspaceOwnershipTransferred` (added by 0014).
- `activityTypeIcon(type)` — per-type icon descriptor. The icon map
  must include entries for `workspace.member_left` (e.g.
  `DoorOpenIcon`) and `workspace.ownership_transferred` (e.g.
  `CrownIcon` or the existing role-change icon).

The members activity tab continues to call them through the new shared
module.

## Permissions

Backend authorization is mandatory.

| Action | Permission key | Scope | Notes |
|---|---|---|---|
| View workspace feed | `activity.view` | workspace | denies on missing membership or permission |
| Include event-scoped rows | `activity.view` plus per-event `event.activity.view` | workspace + per-event | resolver expands the event filter to events the union of workspace role permissions and event memberships allows; rows for events the caller cannot access are excluded even when `includeEventScoped = true` |

Permission visibility:

- The sidebar entry hides without `activity.view`.
- The "Include event activity" toggle is visible to every viewer with
  `activity.view`; the resolver still enforces per-event access at the
  row level.

Privilege escalation: there is no way to widen access through the toggle
because the per-row filter is applied server-side using the caller's
membership + event-membership union.

## Activity Log

This spec is read-only. It writes no activity rows.

## File Handling, If Relevant

Not applicable.

## Token/Code Handling, If Relevant

Not applicable.

## Validation Rules

- `workspaceId`: required UUID; resolver verifies workspace membership
  context.
- `filter.types`: optional string array; values must be non-empty
  strings matching the existing catalog
  ([docs/domains/activity.md §Activity Type Catalog](../domains/activity.md)).
  Unknown types are accepted (no validation error) but result in zero
  rows.
- `filter.actorUserIds`: optional UUID array; max length 50.
- `filter.since` / `filter.until`: optional `DateTime`; when both
  supplied, `since < until`.
- `first`: optional int 1–100; default 25.
- `after`: optional opaque cursor; resolver decodes and validates the
  shape.

Failure modes:

- Missing or unauthorized workspace: `FORBIDDEN`.
- Bad cursor: `INVALID_INPUT` with a generic message.
- `since >= until`: `INVALID_INPUT`.

## State Transitions

Not applicable.

## UI Notes

### Routes

- `/:workspaceSlug/activity` — workspace activity feed page. Lives at
  `apps/dashboard/src/routes/_app/$workspaceSlug/activity/route.tsx`.

### Page structure

- Breadcrumb: `Activity` (single crumb).
- Page header: title `workspaceActivity.title` ("Activity"), subtitle
  `workspaceActivity.subtitle`
  ("Everything that happened in this workspace.").
- Filter row:
  - Search-by-type combobox (multi-select).
  - Actor combobox (multi-select) populated from workspace members.
  - Date range picker (since / until).
  - "Include event activity" toggle (default off).
- Timeline grouped by Today / Yesterday / Earlier headers (locale-aware,
  reuses the helper from 0006).
- Each row: icon + bold action + secondary context + monospaced
  timestamp + actor label. Clicking the actor opens the member detail
  drawer at `/:workspaceSlug/members/:workspaceMembershipId`. Clicking a
  row's target navigates to that record where applicable (workspace
  member, role, event detail when the toggle is on).
- "Load more" button at the bottom drives cursor pagination using
  `hasNextPage`.

### Loading, empty, error

- **Loading**: skeleton rows beneath the filter row.
- **Empty**: when no rows match, render a `Empty` block with copy
  "No activity matches these filters." plus a "Clear filters" action.
- **No-results vs no-rows**: an unfiltered feed in a fresh workspace
  still shows the `workspace.created` row, so a truly empty feed is rare;
  the empty state applies primarily to filtered queries.
- **Error**: page-level `AlertMessage` with retry on query failure.
  `FORBIDDEN` redirects to `/:workspaceSlug/events` with a destructive
  toast.

### Mobile

- Filter row collapses behind a "Filters" sheet trigger. Selected
  filters render as chips on the page.
- The timeline keeps a single column. Actor labels truncate with
  ellipsis.

### Keyboard and focus

- Filters reachable in tab order; `/` focuses the type combobox.
- Row activation: Enter / Space on a focused row navigates to the
  target record.

### Accessibility

- Each row includes an accessible name combining action + actor +
  timestamp.
- The timestamp uses `<time datetime="...">`.
- Filter chips have accessible labels and "Remove filter" buttons.

### i18n

- New namespace: `workspaceActivity.*`
  (e.g. `workspaceActivity.title`,
  `workspaceActivity.filters.types.placeholder`,
  `workspaceActivity.filters.includeEventActivity.label`,
  `workspaceActivity.empty.title`,
  `workspaceActivity.empty.clearFilters`).
- Reused namespaces: `common.*`, `errors.*`,
  `members.detail.activity.*` (until per-type strings are promoted to
  the shared `activity.*` namespace).

## Test Plan

### Backend integration (`apps/api/src/modules/activity/`)

- Default query (no filter, no toggle) returns workspace-scoped rows
  ordered newest-first; rows where `event_id IS NOT NULL` are excluded.
- `includeEventScoped = true` for an Owner returns workspace-scoped rows
  plus every event-scoped row in the workspace.
- `includeEventScoped = true` for a Viewer workspace role with an
  Event Manager event membership on event A and no membership on event B
  returns workspace-scoped rows plus event A's activity but excludes
  event B's activity.
- Filter by `actorUserIds` returns only rows where `actor_user_id` is in
  the set.
- Filter by `types` returns only rows whose `type` is in the set.
- `since` / `until` are respected; `since == until` returns no rows;
  `since > until` rejects with `INVALID_INPUT`.
- Cursor pagination works: the second page starts strictly newer-than
  the previous trailing row's `(createdAt, id)`.
- A caller without `activity.view` receives `FORBIDDEN`.
- Workspace isolation: a caller in workspace B cannot read workspace A's
  feed.
- The resolver never returns rows with the workspace_id mismatching the
  caller's workspace context.

### Backend unit

- Cursor encode/decode helper round-trips correctly.
- `accessibleEventIdsForActivity({ workspaceId, membership, eventMemberships })`
  returns the expected set in three cases: workspace role carries
  `event.activity.view`; workspace role lacks it but event memberships
  fill in two events; no access.
- Query builder produces the documented WHERE clauses for each filter
  combination.

### Dashboard pure-helper unit

- `groupActivityByPeriod` (promoted helper) buckets a sample set into
  Today / Yesterday / Earlier respecting the user's locale.
- `formatActivityRow` (promoted helper) composes the documented summary
  string for the canonical activity types.
- Cursor pagination state machine: appending the next page preserves
  scroll position and dedupes against the in-flight page.

### Manual preview checklist

- Owner: open `/:workspaceSlug/activity`, see workspace-scoped rows for
  every documented activity type produced by 0005, 0006, 0007 mutations.
- Toggle "Include event activity" as Owner: every event-scoped row
  appears, including rows from events the Owner can manage.
- Toggle "Include event activity" as a Viewer + event-manager membership
  on one event: only that event's rows appear under the event-scoped
  category.
- Filter by actor (Admin) → only Admin's rows.
- Filter by type (`workspace.member_role_changed`) → only role-change
  rows.
- Date range filter narrows to the chosen window.
- Pagination: load more produces the next page newer-than the trailing
  row, no duplicates.

### Acceptance Criteria

1. `workspaceActivity(workspaceId, filter, first, after)` resolves to
   an `ActivityConnection` scoped to the caller's workspace, ordered
   newest-first.
2. The default query returns rows where `event_id IS NULL`; the
   `includeEventScoped` toggle expands to event-scoped rows the caller
   can access via the union of workspace role + event memberships.
3. Filters for actor, type, since, and until apply the documented
   semantics; `since >= until` returns `INVALID_INPUT`.
4. Cursor pagination uses the documented `{ createdAt, id }` encoding
   and tie-break.
5. `FORBIDDEN` is returned when the caller lacks `activity.view`.
6. The dashboard sidebar shows an "Activity" entry only when the viewer
   holds `activity.view`.
7. `/:workspaceSlug/activity` renders the page with the documented
   filter row, grouped timeline, and "Load more" pagination.
8. Per-row actor links navigate to the corresponding member drawer;
   per-row target links navigate to the corresponding record where
   available.
9. No new activity types are written. No mutations are introduced.
10. New copy is localized under `workspaceActivity.*` (and any
    promoted shared `activity.*` keys).

## Open Questions

- **Promotion of per-type label keys.** The simplest path keeps existing
  keys under `members.detail.activity.*` and lets the workspace feed
  re-use them. Promoting to a shared `activity.*` namespace is a small
  follow-up.
- **Search by free text.** Out of scope for MVP; the activity summary
  is server-rendered and not full-text indexed.
- **Totals.** The connection returns `totalCount` on first page only.
  If the dashboard requires a stable total across pages, add a
  `_count` resolver later.
- **Caching policy.** urql's graphcache will cache the connection
  per-`workspaceId`-and-filter; mutations that write activity should
  trigger refetch of the feed when the user is on the page. The
  implementation may either rely on urql's automatic invalidation via
  the cache `keys` config or add an explicit invalidation in
  `apps/dashboard/src/lib/urql-client.ts` for `workspaceActivity` after
  any workspace-scoped mutation. Document the choice in the
  implementation handoff.

## Rollout/Migration Notes

- **No migrations.**
- **i18n.** Add the `workspaceActivity.*` namespace.
- **Sidebar.** Update the nav definition in
  `apps/dashboard/src/components/shell/sidebar-nav.tsx` (or equivalent)
  to include the new entry; the rendering already supports permission
  gating via the workspace context's permissions payload.
- **No feature flag required.**

Before event dashboards? **Yes — recommended.** The workspace activity
feed establishes the canonical pattern for activity rendering, filter
behavior, cursor pagination, and permission gating. Event dashboards
will inherit these conventions; landing them at the workspace level
first avoids re-doing the work per-event.
