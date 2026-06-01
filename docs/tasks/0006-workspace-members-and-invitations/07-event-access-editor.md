# 07. Event access editor inside the member detail drawer

## Goal

Render the Event access card on the Details tab. Allow granting per-event
event memberships, revoking per-event event memberships, and changing the
role on an existing per-event row via the revoke + grant sequence the spec
mandates. Surface the explicit partial-failure recovery flow when the revoke
succeeds but the subsequent grant fails.

## Context

[0006-workspace-members-and-invitations.md §Event access card](../../specs/0006-workspace-members-and-invitations.md)
specifies the layout, the role-change implementation as
`revokeEventMembership` followed by `grantEventMembership`, and the explicit
partial-failure recovery alert. [§Validation Rules](../../specs/0006-workspace-members-and-invitations.md#validation-rules)
spells out the grant validation rules and the retry flow.

There is no `updateEventMembership` mutation in MVP per
[0001-core-foundation.md §API or Handler Changes](../../specs/0001-core-foundation.md);
role change is implemented client-side as two sequential mutations.

## Dependencies

- 06 member-detail-drawer-details-tab (the placeholder slot exists).
- 03 dashboard-graphql-documents-and-hooks
  (`useGrantEventMembership`, `useRevokeEventMembership`).
- 0001 core foundation: `grantEventMembership`, `revokeEventMembership`.

## Scope

- Render the Event access card inside the Details tab of the member detail
  drawer (when the row is an active member; pending invitation rows do not
  have an event access card).
- Two header modes:
  - When `eventAccessSummary.allEvents` is **true** (the member's workspace
    role grants any operational event permission), render: "This member
    can access every event through their workspace role." with a read-only
    "All events" card. No per-event editor.
  - When `allEvents` is **false**, render: "This member only sees events
    listed here." with the editable per-event list and a "+ Grant access"
    affordance on the right (hidden without `event.members.manage` on at
    least one event in the workspace).
- Per-event row (`event_memberships` projected through
  `EventMembership` SDL):
  - Event swatch/icon + event name + date range.
  - Per-event role select listing event-scope roles (system event roles
    plus non-deleted custom event roles for the workspace).
  - Remove control (icon button).
  - Behavior:
    - Removing the row fires `revokeEventMembership(eventMembershipId)`.
    - Changing the role fires `revokeEventMembership(currentMembershipId)`
      followed by `grantEventMembership({ workspaceMembershipId, eventId,
      roleId: newRoleId })`. Three outcomes are explicitly handled:
      - **Happy path**: revoke succeeds, grant succeeds. The row's role
        updates and the access state is preserved.
      - **Revoke fails**: no grant is fired. The role select reverts to
        the previously saved role and a destructive toast surfaces the
        backend error. The row remains in its previous state.
      - **Revoke succeeds, grant fails (partial failure)**: render an
        inline `AlertMessage` on the affected row keyed under
        `members.errors.eventRoleChangePartialFailure` (recommended copy
        from spec: "We removed the previous role but couldn't apply the
        new one. Retry to restore access.") with a "Retry" button that
        re-issues only the grant.
      - **Retry from partial failure also fails**: the inline alert
        remains visible with the most recent error, the Retry button
        stays available, and the row still has no event membership.
        The user can also remove the row entirely (already revoked
        server-side) to dismiss the alert and accept the no-access
        state.
- Inline expander row (added when "+ Grant access" is clicked):
  - Event combobox (excludes events for which an event membership with the
    same role already exists; different roles on the same event are allowed
    per the uniqueness rule on `(workspace_membership_id, event_id,
    role_id)`).
  - Role select (event-scope roles only).
  - Cancel / Add access buttons. Submit fires `grantEventMembership`.
- Error mapping for grant:
  - Reject with role wrong scope → field error on the role select.
  - Reject with duplicate `(workspace_membership_id, event_id, role_id)` →
    field error: "This event/role pair already exists."
  - Reject with event not in workspace or event deleted → form error.
  - `permission_denied` → destructive toast.
  - Unknown → destructive toast.

## Non-scope

- Adding any new mutation. `updateEventMembership` is intentionally absent
  from MVP per spec.
- Server-side atomicity for the revoke + grant sequence. The dashboard
  surfaces the partial-failure flow explicitly.
- Activity log writes — the existing mutations handle them.
- Drawer chrome and Workspace role card — owned by Task 06.

## Implementation Notes

- Use the existing dashboard combobox primitive for the event picker. The
  list of events comes from the existing workspace events query
  (introduced by 0002 / 0001 for the event list).
- Optimistic UI is allowed but must not assume server-side atomicity.
  Render the inline alert when the partial-failure state occurs.
- The role select inside per-event rows must filter to roles with
  `scope = 'event'` and `isDeleted = false`. Deleted roles must not appear;
  if a row references a deleted role, render the role name with a muted
  "deleted" suffix and disable the row's role select.
- Permission-aware UI: hide per-event role selects and the "+ Grant
  access" affordance without `event.members.manage` for the relevant
  event. For granularity, the simplest correct behavior is to hide the
  affordance unless the viewer has `event.members.manage` on at least one
  event in the workspace.
- Reuse the same workspace-role list query as Task 06 for role display
  names; do not duplicate.

## Likely Files / Modules

- `apps/dashboard/src/modules/workspaces/members/components/event-access-card.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/members/components/event-membership-row.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/members/components/grant-event-membership-expander.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/members/hooks/use-event-role-change.ts`
  (new — orchestrates revoke + grant with retry semantics)

## Acceptance Criteria

- For a member with `eventAccessSummary.allEvents = true`, the card slot
  on the Details tab renders the read-only "All events" summary content
  in full; no empty placeholder is shown and no per-event editor
  affordance appears.
- For a member with `allEvents = false`, the card renders the per-event
  list and the "+ Grant access" affordance (hidden without
  `event.members.manage` on at least one event).
- Granting an event membership creates a new per-event row.
- Revoking an event membership removes the per-event row.
- Changing the role on a per-event row issues `revokeEventMembership`
  followed by `grantEventMembership` in sequence.
- Revoke-failure on role change: when the revoke fails, no grant fires;
  the role select reverts to the previously saved role; the row stays
  in its previous state; and a destructive toast surfaces the error.
- Partial-failure recovery: when the revoke succeeds and the grant fails,
  the affected row renders the inline alert with the canonical copy and a
  Retry button that re-issues only the grant.
- Retry-also-fails: when the Retry from a partial-failure state itself
  fails, the inline alert remains with the most recent error and Retry
  stays available. The row continues to have no event membership.
- The event combobox excludes events for which an event membership with
  the same role already exists; different roles on the same event are
  allowed.
- Granting an event in a different workspace, a deleted event, or with a
  workspace-scope role is rejected by the backend; the UI surfaces the
  error via the documented mapping.
- The card is only visible on the active-member drawer content; pending
  invitations do not render it.

## Test Expectations

Per [operating-manual.md §13](../../dev/operating-manual.md) and
[`apps/dashboard/CLAUDE.md`](../../../apps/dashboard/CLAUDE.md), dashboard
tests are Vitest `*.test.ts` only: pure-logic helpers, hooks, decision
helpers, and error mapping co-located beside the helper. Do not add
`*.test.tsx`, React Testing Library, jsdom, route integration tests, or
MSW. Destructive-safety, security-gating, and partial-failure recovery
verification happens in the preview workflow.

- **Vitest unit (logic only — covered by Task 12)**:
  - Role-change plan builder returns the two-step plan
    `[revoke(currentMembershipId), grant({ workspaceMembershipId, eventId, roleId: newRoleId })]`.
  - Partial-failure recovery plan returns the single-step retry
    `[grant(...)]` only.
- **Manual preview check (partial-failure recovery — covered by
  Task 12)**: induce a state where `revokeEventMembership` succeeds
  and `grantEventMembership` fails (dev-tooling network override or
  a temporary backend toggle); the inline alert appears with
  canonical copy and a Retry button; Retry re-issues only the grant;
  a second failing retry leaves the alert visible. This is the only
  multi-step client-side flow with a known half-failure window, so
  it is the highest-priority item in the Task 12 preview checklist.
- **Manual verification (preview workflow)**:
  - Grant adds a new per-event row.
  - Revoke removes the row.
  - Role change issues revoke + grant in sequence on the happy path.
  - Revoke-failure on role change: no grant fires; role select reverts.
  - Different roles on the same event are allowed (combobox does not
    exclude an event when only the role differs).
  - All-events header path renders the read-only "All events" summary
    in full without an editor.
- Backend coverage in Task 11 + already-existing 0001 mutation tests.

## Permission / Security Notes

- Backend authorization is mandatory: both mutations enforce
  `event.members.manage` for the target event regardless of UI state.
- Workspace isolation is enforced server-side: the event must belong to
  the same workspace, must not be deleted, the target workspace membership
  must be active, the role must have `scope = 'event'` and must not be
  deleted. The backend rejects duplicate
  `(workspace_membership_id, event_id, role_id)`.
- Frontend permission gating (hiding affordances) is convenience only.
- Permission checks fail closed.
- Activity metadata never includes raw URLs, storage keys, or other
  secrets.

## Activity Logging Notes

- `event.membership_granted` — target `event_membership`, metadata
  `{ workspace_membership_id, role_id, event_id }`.
- `event.membership_revoked` — target `event_membership`, metadata `{}`.
- Partial-failure flow: the audit trail will show
  `event.membership_revoked` and (on retry success)
  `event.membership_granted`. This is expected behavior per the spec;
  consumers of activity feeds should not be surprised by the pair.
- The dashboard does not write activity directly.

## Handoff Notes

- Task 10 finalizes locale strings for partial-failure alert copy.
- Task 12 covers the partial-failure flow with at least one assertion that
  verifies the Retry button re-issues only the grant.
