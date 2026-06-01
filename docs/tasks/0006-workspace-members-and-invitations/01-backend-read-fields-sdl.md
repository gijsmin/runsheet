# 01. Backend read-only SDL fields on WorkspaceMember

## Goal

Add the three read-only SDL fields on `WorkspaceMember` introduced by 0006:
`eventAccessSummary`, `eventMemberships`, and `activity`. This task is
SDL/codegen-only: it defines the GraphQL contract and runs the repo's
existing generation/type commands if required. Resolver business logic,
repository helpers, and DataLoaders are owned by Task 02. No new mutations,
tables, or migrations are added.

## Context

[0006-workspace-members-and-invitations.md §New GraphQL read fields](../../specs/0006-workspace-members-and-invitations.md)
specifies the three new SDL read fields:

- `WorkspaceMember.eventAccessSummary: EventAccessSummary!` — derived
  summary with `allEvents: Boolean!` and `specificEventCount: Int!`.
- `WorkspaceMember.eventMemberships: [EventMembership!]!` — backed by
  reads against `event_memberships` for this workspace membership.
- `WorkspaceMember.activity(after: String, first: Int): ActivityConnection!`
  — paginated activity feed scoped to the member per the inclusion rule
  documented in the spec.

The two existing root queries `workspaceMembers(workspaceId, status)` and
`workspaceInvitations(workspaceId, includeAccepted, includeRevoked)` are
unchanged. No unified-connection type is introduced.

## Dependencies

- 0001 core foundation: every underlying table (`workspace_memberships`,
  `event_memberships`, `roles`, `activity_log`, `workspace_invitations`)
  and the existing root queries.
- 0002 dashboard shell: not a backend dependency but the surface that will
  consume these fields.

## Scope

- Add SDL under `apps/api/schema/workspace.schema.graphql` for the three
  new fields plus the new
  `EventAccessSummary` object type and the `ActivityConnection` /
  `ActivityEdge` / cursor-based pagination types if they are not already
  defined for activity.
- Run the repo's existing GraphQL/type generation command if adding SDL
  requires generated artifacts. Do not hand-edit generated GraphQL/type
  files.
- Document the resolver contract Task 02 must satisfy for
  `WorkspaceMember.eventAccessSummary`, `WorkspaceMember.eventMemberships`,
  and `WorkspaceMember.activity`; do not implement resolver business logic
  in this task.
- `eventAccessSummary.allEvents` is true when the workspace role's
  `permissions` array contains **any** operational event permission key:
  `event.view`, `event.update`, `event.archive`, `event.restore`,
  `event.delete`, `event.settings.manage`, `event.members.manage`,
  `event.activity.view`. Task 02 should keep this list as a module-local
  constant under the members concern folder, not in `packages/validation`
  (it is a backend-only authorization helper).
- `eventAccessSummary.specificEventCount` is the count of `event_memberships`
  rows for this workspace membership across all events in the workspace.
- `eventMemberships` returns the full list (not paginated in MVP) for the
  drawer to render per-event rows.
- `activity` resolves a cursor-based connection. Default page size: 25.
  Newest-first ordering. `pageInfo.hasNextPage` exposed.
- The activity inclusion rule (per the spec's §Member detail Activity tab —
  inclusion rule) must hold:
  - `activity_log.workspace_id` equals the active workspace
  - the viewer holds the per-scope activity-view permission (workspace-scoped
    rows: `activity.view` via workspace role; event-scoped rows:
    `event.activity.view` via workspace role or event membership for the
    target event)
  - at least one of: actor is the member's user; target is the member's
    workspace membership; target is a `workspace_invitation` whose
    `metadata.email` matches the member's user email.
- Mappers convert DB rows into GraphQL shapes per [operating-manual.md §5](../../dev/operating-manual.md).

## Non-scope

- Field resolver business logic, DataLoader implementations, repository
  batch helpers, and per-request loader construction — owned by Task 02.
  Task 01 must not land stubs that pretend to enforce authorization or
  return placeholder data.
- New persisted columns or migrations. The spec is explicit there are none.
- Member-list root queries; those stay as-is.
- Activity write paths; they remain owned by the existing mutations and the
  `core/activity/record.ts` helper.

## Implementation Notes

- Per [operating-manual.md §5](../../dev/operating-manual.md), Task 02
  should implement one resolver per file under
  `apps/api/src/modules/workspaces/members/` (or the existing members
  concern folder). Task 01 only prepares the SDL contract those resolvers
  will implement.
- Activity-connection type re-use: before any implementation work,
  inspect `apps/api/schema/*.schema.graphql` and the generated SDL to
  verify whether `ActivityConnection`, `ActivityEdge`, and the cursor
  pagination scaffolding already exist. Document the result in the PR
  description: either "reused existing `ActivityConnection`" or
  "introduced `ActivityConnection` / `ActivityEdge`" with the exact SDL
  diff. Do not leave the decision as a runtime branch.
- Task 02 must add a DataLoader whenever a resolver could cause N+1. Both
  `eventAccessSummary` and `eventMemberships` are per-row reads and must be
  batched.
- `activity` is a more nuanced query because of the inclusion rule; Task 02
  does not have to DataLoader-batch it in MVP, but the resolver must enforce
  the per-record activity-view permission rather than over-fetching.
- All three future resolvers must respect workspace isolation: they receive
  a `WorkspaceMember` already authorized through `workspace.members.view`;
  permissions are re-checked server-side, never trusted from the client.

## Likely Files / Modules

- `apps/api/schema/workspace.schema.graphql` — add SDL.
- `apps/api/schema/activity.schema.graphql` — only if
  `ActivityConnection`/cursor types are missing.
- Generated GraphQL/type artifacts, if the repo's codegen produces them
  from SDL. Do not hand-edit these files.

## Acceptance Criteria

- SDL exposes `WorkspaceMember.eventAccessSummary: EventAccessSummary!`,
  `WorkspaceMember.eventMemberships: [EventMembership!]!`, and
  `WorkspaceMember.activity(after: String, first: Int): ActivityConnection!`.
- `EventAccessSummary` exposes `allEvents: Boolean!` and
  `specificEventCount: Int!`.
- No resolver business logic, repository helpers, or DataLoaders are added
  in this task.
- The resolver contract for Task 02 is documented clearly enough for the
  implementation agent to enforce `eventAccessSummary`, `eventMemberships`,
  and `activity` behavior without revisiting product decisions.
- `pnpm codegen` and `pnpm --filter @runsheet/api typecheck` pass.
- No new persisted columns or migrations are added.

## Test Expectations

- No standalone business-logic tests are expected in this SDL-only task.
- Integration tests for the new fields live in Task 11 after Task 02 adds
  resolvers and loaders.

## Permission / Security Notes

- Backend authorization is mandatory for the resolvers Task 02 implements:
  the parent `WorkspaceMember` must be authorized via
  `workspace.members.view`. Each new field re-derives workspace context from
  a verified membership.
- Workspace isolation must be enforced server-side by Task 02:
  `eventMemberships` and `activity` filter to the active workspace
  exclusively.
- Permission checks fail closed.
- Activity metadata never includes tokens, hashes, passwords, secrets, raw
  URLs, storage keys, cookies, or authorization headers — the existing
  denylist in `core/activity/metadata.ts` (or its current location)
  already enforces this on write; reads must not bypass the per-record
  activity-view permission gate. The `activity` field resolver may
  project `activity_log.metadata` directly because the write-time
  denylist already enforces the contract. If a future read-time filter
  is added (defense-in-depth against historical rows), it must use the
  same canonical denylist source rather than a fork; do not silently
  widen the projection.
- Frontend permission guards are convenience only.

## Activity Logging Notes

- This task is read-only. No new activity types are introduced.
- Existing activity types consumed by `activity` resolver include
  `workspace.member_invited`, `workspace.invitation_revoked`,
  `workspace.member_joined`, `workspace.member_role_changed`,
  `workspace.member_removed`, `event.membership_granted`, and
  `event.membership_revoked` per the spec.

## Handoff Notes

- Task 02 implements the repository helpers, DataLoaders, and field
  resolvers for the SDL added here.
- Task 03 wires the dashboard to read these fields.
- Task 11 covers the backend integration tests for the new fields and the
  inclusion rule.
