# 08. Member detail drawer — Activity tab

## Goal

Render the Activity tab inside the active-member detail drawer: a derived
feed of activity rows that involve the target active workspace member,
grouped by Today / Yesterday / Earlier headers, with search, event filter,
type filter, and cursor pagination. Read-only.

## Context

[0006-workspace-members-and-invitations.md §Activity tab](../../specs/0006-workspace-members-and-invitations.md)
and [§Member detail Activity tab — inclusion rule](../../specs/0006-workspace-members-and-invitations.md#member-detail-activity-tab--inclusion-rule)
define the feed shape, the inclusion rule, the pagination size, and the
empty state copy. The backend SDL field
`WorkspaceMember.activity(after, first)` shipped in Tasks 01–02 returns the
filtered feed; the dashboard consumes it via `useWorkspaceMemberActivity`
from Task 03.

Pending invitations are not `WorkspaceMember` records. They do not show a
full Activity tab in MVP unless the approved spec is updated with a dedicated
`WorkspaceInvitation.activity` (or equivalent) contract.

## Dependencies

- 06 member-detail-drawer-details-tab (drawer chrome and tabs exist).
- 03 dashboard-graphql-documents-and-hooks
  (`useWorkspaceMemberActivity`).
- 01 backend-read-fields-sdl + 02 batch helpers (the field exists).

## Scope

- Render the Activity tab content when the active route is the
  `/activity` child segment of the active-member detail drawer
  (`/:workspaceSlug/members/:workspaceMembershipId/activity`). Default page
  size: 25 rows; the cursor connection drives pagination.
- Add the new route file:
  - `apps/dashboard/src/routes/_app/$workspaceSlug/members/$workspaceMembershipId/activity.tsx`
- Pending invitation detail remains the invitation summary/actions surface
  from Tasks 05–06. Do not add an invitation `/activity` route or a broad
  workspace activity query in this task.
- Tab header includes a small count badge derived from `pageInfo` /
  `totalCount` if available; otherwise omit the count badge until the
  field exists (the drawer header tab pill already shows the count from
  Task 06's drawer chrome).
- Filters:
  - Search input — text substring on the rendered activity rows' action
    label and actor name.
  - Event filter — narrows to rows whose target or actor scope matches the
    selected event. Driven by the existing workspace events query.
  - Type filter — narrows to one or more activity types from
    [activity.md §Activity Type Catalog](../../domains/activity.md).
- Body:
  - Timeline grouped by Today / Yesterday / Earlier headers (locale-aware).
  - Each row: icon + bold action + secondary context + monospaced
    timestamp. The timestamp uses `<time datetime="…">` for accessibility.
  - Bottom "Load more" button drives cursor pagination.
- Empty state: `members.detail.activity.empty` ("No activity yet.").
- Loading: row skeletons; load-more button shows a disabled spinner state.
- Error: in-drawer `AlertMessage` with retry.

## Non-scope

- Writing to the activity log. The feed is read-only.
- Adding new activity types or extending the inclusion rule. The spec
  defines the minimum; richer feeds are deferred.
- Backend changes — the field was added in Task 01.
- Mobile sheet polish — owned by Task 10.
- Pending-invitation activity. A future invitation activity feed must be
  backend-authorized and scoped by invitation id plus workspace membership
  context; it must not rely on broad workspace activity plus client-side
  filtering.

## Implementation Notes

- The cursor connection returns newest-first. Group rows into Today /
  Yesterday / Earlier on the client using the workspace's current date.
- The Type filter list should include only the activity types that can
  appear in this feed per the spec's inclusion rule plus the existing
  enumeration in `docs/domains/activity.md`. Do not invent activity types.
- The Event filter is most useful when the member has event memberships;
  for members without any event scope rows it can render disabled.
- Per [operating-manual.md §11](../../dev/operating-manual.md), do not log
  GraphQL variables or member ids.

## Likely Files / Modules

- `apps/dashboard/src/modules/workspaces/members/components/member-activity-tab.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/members/components/activity-row.tsx`
  (new; reuse a shared component if one exists)
- `apps/dashboard/src/modules/workspaces/members/components/activity-filters.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/members/hooks/use-activity-grouping.ts`
  (new — locale-aware grouping helper)

## Acceptance Criteria

- Activity tab renders when the active-member `/activity` child route is
  active.
- Feed is grouped by Today / Yesterday / Earlier headers.
- Search, event, and type filters narrow the feed.
- Empty state copy resolves to `members.detail.activity.empty`.
- "Load more" drives cursor pagination; `endCursor` and `hasNextPage`
  are respected.
- Activity rows include accessible names combining action + actor +
  timestamp; timestamps use `<time datetime="…">`.
- Activity metadata is never displayed raw; rows render structured copy
  built from the activity type and metadata fields.

## Test Expectations

Per [operating-manual.md §13](../../dev/operating-manual.md) and
[`apps/dashboard/CLAUDE.md`](../../../apps/dashboard/CLAUDE.md), dashboard
tests are Vitest `*.test.ts` only: pure-logic helpers, hooks, decision
helpers, and error mapping co-located beside the helper. Do not add
`*.test.tsx`, React Testing Library, jsdom, route integration tests, or
MSW. Destructive-safety, security-gating, and partial-failure recovery
verification happens in the preview workflow.

- Backend tests in Task 11 prove the inclusion rule.
- **Vitest unit (logic only — covered by Task 12)**:
  - Locale-aware Today / Yesterday / Earlier grouping helper against a
    fixed `now` clock.
  - Type filter predicate: limits rows to the selected activity types.
  - Event filter predicate: limits rows to the selected event id.
  - Search predicate: substring match on rendered action label / actor
    name.
- **Manual verification (preview workflow)**:
  - Activity rows render with icon + action + actor + timestamp.
  - Filters narrow the rendered set.
  - "Load more" triggers a fetch with the previous `endCursor` and
    appends the new rows.
  - Empty state renders for a member with no activity.

## Permission / Security Notes

- Backend authorization is mandatory: the field resolver re-applies the
  per-record activity-view permission gate per the spec's inclusion rule.
  The dashboard does not duplicate the gate.
- Workspace isolation is enforced server-side. The slug is a routing
  convenience.
- Permission checks fail closed.
- Activity metadata denylist applies: never display tokens, hashes, raw
  URLs, storage keys, passwords, or secrets.
- The activity row component must not expose any raw metadata fields the
  spec's structured copy omits.
- Pending invitation rows do not expose a full Activity tab in MVP. Any
  future invitation activity feed must be backed by a dedicated authorized
  backend read contract, not broad workspace activity filtered in the client.

## Activity Logging Notes

- Read-only surface. No activity rows are written by this task.
- Activity rows consumed include: `workspace.member_invited`,
  `workspace.invitation_revoked`, `workspace.member_joined`,
  `workspace.member_role_changed`, `workspace.member_removed`,
  `event.membership_granted`, `event.membership_revoked`, plus any other
  rows that pass the inclusion rule (e.g. `workspace.updated` when the
  member was the actor).

## Handoff Notes

- Task 10 finalizes the locale catalog for activity row copy and filter
  labels.
- Task 12 covers the assertion set above.
