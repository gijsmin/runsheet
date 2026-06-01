# Member Self-Leave & Ownership Transfer

## Status

shipped

## Audit notes (2026-05-21)

- Final status: `shipped`.
- Evidence: `leaveWorkspace` and `transferWorkspaceOwnership`
  resolvers wired in `apps/api/src/modules/workspaces/resolvers.ts`
  with mutations
  [apps/api/src/modules/workspaces/mutations/leave-workspace.ts](../../apps/api/src/modules/workspaces/mutations/leave-workspace.ts)
  and `transfer-workspace-ownership.ts`; activity types
  `workspace.member_left` and `workspace.ownership_transferred`
  registered in `apps/api/src/core/activity/types.ts` and recorded by
  `…/members/activity.ts`; backend coverage at
  `apps/api/src/modules/workspaces/members/ownership-flows.integration.test.ts`;
  dashboard hooks `use-leave-workspace.ts` and
  `use-transfer-workspace-ownership.ts`; dialogs
  `leave-workspace-dialog.tsx` and
  `transfer-ownership-settings-dialog.tsx`; Danger zone consolidation
  at `apps/dashboard/src/modules/workspaces/settings/components/danger-zone-section.tsx`.
- Remaining gaps: none material. UserMenu intentionally not touched
  per spec.

## Context

Today a workspace member can be removed only by another member with
`workspace.members.remove`. There is no "Leave workspace" affordance.
[0001-core-foundation.md §Non-Goals](0001-core-foundation.md) excluded
self-removal explicitly: "A 'leave workspace' self-removal mutation."

Ownership transfer is performed implicitly by an Owner calling
`updateWorkspaceMemberRole(targetMembershipId, ownerRoleId)` on another
active member, then optionally demoting themselves to a non-Owner role.
[0006-workspace-members-and-invitations.md](0006-workspace-members-and-invitations.md)
already enforces:

- Last-Owner protection (a workspace must always have at least one
  active Owner membership).
- Owner-target protection (only Owners can change another Owner's role
  or invite into the Owner role).
- Self-removal blocking (`removeWorkspaceMember` rejects self target).

The two-step Owner-on-Owner transfer pattern works but has no guard rail
in the UI: there is no confirmation dialog explaining the consequences,
no warning that the current Owner will lose Owner permissions, and no
dedicated mutation that makes the intent explicit in activity history.
[docs/domains/users-roles-and-permissions.md §Owner](../domains/users-roles-and-permissions.md)
says "Ownership transfer should be explicit," and
[0006 §Open Questions](0006-workspace-members-and-invitations.md)
flags this as deferred.

This spec resolves both gaps:

1. Add a `leaveWorkspace` flow that lets a member remove themselves
   safely.
2. Add an explicit "Transfer ownership" flow that wraps the existing
   Owner-on-Owner role change in a strongly-confirmed UI and a single
   server-side mutation, so the action is unambiguous in activity
   history.

Affected personas: every active workspace member (for self-leave) and
Owners (for transfer ownership).

## Goals

- Let any active workspace member leave the workspace via
  `leaveWorkspace(workspaceId)`. The mutation requires an authenticated
  session and an active membership in the target workspace; **no
  permission key gates self-leave** (it is not an RBAC capability —
  capability strictly decreases). The same canonical protections still
  apply (last-owner protection for Owner callers, workspace isolation,
  cascade-removal of event memberships).
- Let an Owner transfer ownership to another active workspace member
  via a single explicit `transferWorkspaceOwnership` mutation that
  performs the role swap atomically and records distinct activity rows
  describing the transfer.
- Surface both affordances in the Workspace Settings Danger Zone
  (`/$workspaceSlug/settings`):
  - A "Leave workspace" row visible to every active member.
  - A "Transfer ownership" row visible only to Owner-system-role
    callers.
  Consolidating both in the Danger Zone — alongside the
  workspace-deactivation flow owned by 0015 — keeps destructive
  workspace-level actions in one place and matches the convention
  established by [0005-workspace-settings.md](0005-workspace-settings.md)
  §Danger zone. The member detail drawer and the workspace shell
  UserMenu are not modified by this spec.
- Update activity logging so transfer-of-ownership produces a clear
  history (`workspace.ownership_transferred`) rather than two ambiguous
  `workspace.member_role_changed` rows.

## Non-Goals / Out of Scope

- **Workspace deactivation.** Tracked in
  [0015-workspace-deactivation-and-deletion.md](0015-workspace-deactivation-and-deletion.md).
- **Multi-owner transfer (e.g. ownership held by multiple members).**
  Out of scope; the data model assumes a single Owner role per
  membership.
- **Notification email to the new Owner / the leaving member.** Future;
  depends on
  [0010-transactional-email-infrastructure.md](0010-transactional-email-infrastructure.md).
- **Restoring a removed member.** Removal is final per
  [0001-core-foundation.md §State Transitions](0001-core-foundation.md).
- **Self-leave during an active event role / pending invitation
  conflict.** The existing cascade rule for event memberships applies.
- **A "leave workspace" mutation that also deactivates the workspace if the
  caller is the last Owner.** Last-Owner protection rejects; the user
  must transfer ownership first or use the workspace-deactivation
  flow.
- **A new permission key.** `leaveWorkspace` uses the existing
  `workspace.members.remove` permission applied to self;
  `transferWorkspaceOwnership` uses the existing
  `workspace.members.update` permission plus the Owner-target rule.

## Product Docs Consulted

- [docs/README.md](../README.md)
- [docs/product/mvp.md](../product/mvp.md) §Workspaces
- [docs/product/core-flows.md](../product/core-flows.md) §Flow 1
- [docs/product/glossary.md](../product/glossary.md) — workspace
  member, workspace role

## Domain Docs Consulted

- [docs/domains/workspaces.md](../domains/workspaces.md) §Workspace
  Member, §Workspace Role, §Removing Members, §Workspace Membership
  Status, §Activity History, §Security Rules
- [docs/domains/users-roles-and-permissions.md](../domains/users-roles-and-permissions.md)
  §Owner, §Changing Workspace Roles, §Membership Removal, §Open
  Questions
- [docs/domains/activity.md](../domains/activity.md) §Workspace Activity
- [docs/ai/CONVENTIONS.md](../ai/CONVENTIONS.md)

## Decisions Applied

- **Two new mutations, not generic role-change reuse.**
  - `leaveWorkspace(workspaceId: ID!): SuccessResponse!`: distinct from
    `removeWorkspaceMember` so the audit trail and dashboard error
    handling can differentiate "removed by someone else" from "left of
    their own accord". Backend semantics overlap with
    `removeWorkspaceMember` (last-owner protection, cascade-removal of
    event memberships, finality) but the actor + activity type differ.
    No permission key is required; an authenticated session plus an
    active membership in the target workspace is sufficient.
  - `transferWorkspaceOwnership(workspaceId: ID!, targetMembershipId: ID!,
    demoteCallerToRoleId: ID!): TransferWorkspaceOwnershipPayload!`:
    distinct from `updateWorkspaceMemberRole` because the mutation
    runs two role changes atomically and emits a single canonical
    workspace-level activity row in addition to the per-member role
    change rows. `workspaceId` is kept explicit (unlike
    `updateWorkspaceMemberRole`) because this is a high-risk
    workspace-scoped action and the resolver verifies the caller's
    active membership in `workspaceId` **before** any lookup of target
    or demote role. That order is what prevents the workspace-isolation
    enumeration leak (see Decisions Applied below).
- **Activity types.**
  - `workspace.member_left` for `leaveWorkspace`. Target:
    `workspace_member`. Metadata `{}` (or
    `{ cascaded_event_memberships: <count> }` for observability).
  - `workspace.ownership_transferred` for
    `transferWorkspaceOwnership`. Target: `workspace`. Metadata
    `{ from_membership_id, to_membership_id, demoted_to_role_id }`.
  - The mutation also writes the two underlying
    `workspace.member_role_changed` rows for the role swap (one for
    the previous Owner, one for the new Owner) so the per-member
    activity tabs remain accurate. The `workspace.ownership_transferred`
    row is the workspace-level summary.
- **Last-Owner protection on `leaveWorkspace`.** Reject when the caller
  is the only active Owner. Suggest "Transfer ownership first" in the
  UI.
- **No self-target Owner restriction on `leaveWorkspace`.** Owner
  callers may leave provided last-owner protection holds. Owner-target
  protection is trivially satisfied (caller acts on their own
  membership; their role on both sides is identical).
- **`transferWorkspaceOwnership` requires Owner caller and active
  target.** The target must be an active workspace member in the same
  workspace as the supplied `workspaceId` and must not already be the
  Owner system workspace role and must not be the caller's own
  membership. The demote-to role must be a workspace-scope role
  (`scope = 'workspace'`, `deleted_at IS NULL`); system roles are
  accepted regardless of `workspace_id`; custom workspace roles must
  match `workspace_id = workspaceId`; if the demote-to role is the
  Owner system workspace role, the mutation rejects (no-op with
  confusing activity).
- **Cross-workspace IDs return `NOT_FOUND` (security-critical, applies to `transferWorkspaceOwnership`).**
  Returning `INVALID_INPUT` or `FORBIDDEN` for ids the caller cannot
  read across workspaces leaks existence to an attacker iterating
  UUIDs. For `transferWorkspaceOwnership` specifically:
  - When the caller has no active membership in the supplied
    `workspaceId`, the resolver returns `NOT_FOUND` (NOT `FORBIDDEN`).
  - When `targetMembershipId` is missing, `status='removed'`, or
    `targetMembership.workspaceId !== workspaceId`, the resolver
    returns `NOT_FOUND`.
  - When `demoteCallerToRoleId` is missing, soft-deleted, or a custom
    role with `workspace_id IS NOT NULL AND workspace_id !== workspaceId`,
    the resolver returns `NOT_FOUND`. Deleted roles are treated as
    unavailable and indistinguishable from missing roles.
  - `FORBIDDEN` is reserved for the case where the caller IS an active
    member of `workspaceId` but lacks Owner authority (Owner-target
    rule).
  - `INVALID_INPUT` is reserved for inputs the attacker already owns
    (demote role wrong scope, demote role is Owner, target already
    Owner, target is caller).
  - `leaveWorkspace` is an explicit exception: it rejects non-members
    with `FORBIDDEN`, not `NOT_FOUND`. The caller always supplies a
    `workspaceId` they obtained from their own membership UI; this
    mutation does not expand the workspace-enumeration surface. See
    the implementation step for `leaveWorkspace` below.
- **Error contract — no new error codes.** Reuse the existing
  `FORBIDDEN` + canonical sentences pattern; the dashboard
  `member-error-map.ts` extends its string-match table for last-owner
  ("A workspace must always have at least one active Owner.") and
  Owner-target ("Only Owner can manage Owner memberships."). No
  `LAST_OWNER_PROTECTED` / `OWNER_TARGET_PROTECTED` codes are
  introduced.
- **Atomicity and serialization.** Both mutations call
  `repos.workspaceMemberships.lockWorkspaceMemberships(workspaceId)`
  (existing advisory transaction lock) at the start of the
  transaction, then re-read all inputs and re-check all rules inside
  the lock. All state changes and activity rows commit inside the
  same transaction; any failure rolls back every state change and
  every activity row.
- **Activity summary strings.** Composed at write time, per
  `docs/domains/activity.md §Generating Summary Text`:
  - `workspace.member_left`: "<actor display name> left the workspace".
  - `workspace.ownership_transferred`: "<actor display name>
    transferred ownership to <new owner display name> and became
    <demoted role name>".
  Names come from rows already loaded in the transaction. If a
  display name cannot be resolved from those rows, fall back to a
  stable generic label ("a member", the role's `key`, or "a workspace
  role") rather than omitting the activity row or issuing extra
  non-transactional lookups. The two underlying
  `workspace.member_role_changed` rows use the existing role-change
  summary composer.
- **`demoteCallerToRoleId` is required.** Forcing the caller to pick a
  new role makes the consequences explicit. Defaults to the Admin
  system workspace role in the dashboard UI; the user can change it
  before confirming.
- **Atomicity.** Both role changes commit in a single transaction. If
  any step fails, neither change is persisted.
- **Cascade on `leaveWorkspace`.** Same as `removeWorkspaceMember`:
  cascade-remove the caller's event memberships in the same
  transaction.
- **UI placement: Workspace Settings → Danger Zone.** Both affordances
  live on `/$workspaceSlug/settings` inside a Danger Zone panel,
  alongside the workspace-deactivation flow owned by 0015. The
  shared `LeaveWorkspaceDialog` (in
  `apps/dashboard/src/modules/workspaces/members/components/`) and a
  settings-owned `TransferOwnershipSettingsDialog` (in
  `apps/dashboard/src/modules/workspaces/settings/components/`) drive
  the mutations. This consolidates destructive workspace-level actions
  in one location and avoids one-off drawer / dropdown affordances.
  Earlier iterations of this spec also placed Leave on the member
  drawer self row and in the workspace shell UserMenu; that placement
  was rejected in favor of the Settings Danger Zone before
  implementation.
- **i18n keys under `workspaceSettings.dangerZone.*` for the Settings
  rows and under `members.detail.{leaveWorkspace,transferOwnership}.*`
  for the dialog internals.** The shell UserMenu is not touched by
  this spec, so no `shell.*` keys are added.

## Data Model Changes

None. No new tables or columns. The existing membership and role rows
support both flows.

## API or Handler Changes

### SDL additions

```graphql
extend type Mutation {
  leaveWorkspace(workspaceId: ID!): SuccessResponse!
  transferWorkspaceOwnership(
    workspaceId: ID!
    targetMembershipId: ID!
    demoteCallerToRoleId: ID!
  ): TransferWorkspaceOwnershipPayload!
}

type TransferWorkspaceOwnershipPayload {
  workspace: Workspace!
  previousOwner: WorkspaceMember!
  newOwner: WorkspaceMember!
}
```

`workspaceId` stays explicit on `transferWorkspaceOwnership` (unlike
`updateWorkspaceMemberRole(memberId, roleId)` and
`removeWorkspaceMember(memberId)`, which derive workspace from the
membership id) so the resolver can verify the caller's active
membership in `workspaceId` before any lookup of target or demote
role. That ordering is what prevents the enumeration leak described
in Decisions Applied.

After editing SDL, run `pnpm codegen`.

### Backend handler behavior

`leaveWorkspace`:

1. `requireAuth(ctx)`.
2. Resolve the caller's active workspace membership in `workspaceId`.
   Reject `FORBIDDEN` if none. (Self-leave does not require a permission
   key — the caller is only acting on their own seat.)
3. Inside a transaction:
   - `repos.workspaceMemberships.lockWorkspaceMemberships(workspaceId)`
     (advisory transaction lock).
   - Re-read the caller's active membership inside the lock.
   - Last-owner protection:
     `assertNotRemovingLastOwner({ repos, workspaceId, targetMembershipId: caller.membershipId, action: 'remove' })`.
     Throws `FORBIDDEN` with the canonical sentence "A workspace must
     always have at least one active Owner." when the caller is the
     only active Owner. The dashboard renders the leave-specific helper
     copy "Transfer ownership before leaving — you're currently the
     only Owner." via the existing error mapper; the canonical sentence
     stays the load-bearing source of truth.
   - Count the caller's event memberships before deletion (this number
     becomes `cascaded_event_memberships` in activity metadata).
   - Set `workspace_memberships.status = 'removed'`, `removed_at = now()`.
   - Cascade-remove the caller's `event_memberships` rows (reuse
     `repos.eventMemberships.removeAllForMembership(membershipId)`).
   - Record `workspace.member_left` with target
     `workspace_member` = caller's membership id. Metadata:
     `{ cascaded_event_memberships: <count> }`. Summary:
     "<actor display name> left the workspace".
4. Cookies stay set. The caller still has a session; only the
   membership is gone. The dashboard refetches `AppBootstrapQuery`
   after the mutation and navigates to `/workspaces` (or
   `/workspaces/new` if the caller has no other memberships).
5. Return `{ success: true }`.

`transferWorkspaceOwnership`:

The step order matters: the caller's membership in `workspaceId` is
verified **before** any lookup that could leak the existence of a
target or role id.

1. `requireAuth(ctx)`.
2. Resolve the caller's active workspace membership in `workspaceId`.
   Reject `NOT_FOUND` if the caller has no active membership in that
   workspace (do NOT return `FORBIDDEN` here — that would leak the
   workspace's existence to an attacker iterating workspace ids).
3. Look up `targetMembershipId`; reject `NOT_FOUND` if missing,
   `status='removed'`, OR `targetMembership.workspaceId !== workspaceId`.
4. Look up `demoteCallerToRoleId`; reject:
   - `NOT_FOUND` if missing, `deleted_at IS NOT NULL`, OR
     `role.workspace_id IS NOT NULL AND role.workspace_id !== workspaceId`.
     Deleted roles are treated as unavailable and indistinguishable
     from missing roles; the handler does not branch on `deleted_at`
     to return a different code.
   - `INVALID_INPUT` if `scope !== 'workspace'` or
     `roleId === ownerRoleId`.
5. Owner-target rule (fires only after the caller is confirmed in
   `workspaceId`, so this `FORBIDDEN` does not leak workspace
   existence):
   `assertCallerCanManageOwnerTarget({ callerRoleId, targetCurrentRoleId, targetNextRoleId: ownerRoleId, ownerRoleId })`.
   Throws `FORBIDDEN` ("Only Owner can manage Owner memberships.")
   when the caller is not Owner.
6. Reject `INVALID_INPUT` ("Member is already the Owner.") if
   `targetMembership.roleId === ownerRoleId`.
7. Reject `INVALID_INPUT` ("Cannot transfer ownership to yourself.")
   if `targetMembershipId === caller.membershipId`.
8. Inside a transaction:
   - `repos.workspaceMemberships.lockWorkspaceMemberships(workspaceId)`.
   - Re-read target membership, caller membership, and demote-to role.
   - Re-check the cross-workspace, Owner-target, target-not-Owner,
     and role-validity rules under the same
     `NOT_FOUND` / `FORBIDDEN` / `INVALID_INPUT` classification as the
     pre-flight pass.
   - Update `workspace_memberships.role_id` for the target to the
     Owner system workspace role.
   - Update `workspace_memberships.role_id` for the caller to
     `demoteCallerToRoleId`.
   - Record `workspace.member_role_changed` for the target
     (`{ "role_id": { "from": <prev>, "to": <Owner> } }`).
   - Record `workspace.member_role_changed` for the caller
     (`{ "role_id": { "from": <Owner>, "to": <demoteCallerToRoleId> } }`).
   - Record `workspace.ownership_transferred` with target `workspace`,
     metadata
     `{ from_membership_id, to_membership_id, demoted_to_role_id }`,
     summary "<actor display name> transferred ownership to <new
     owner display name> and became <demoted role name>". If a display
     name cannot be resolved from rows already loaded in the
     transaction, fall back to a stable generic label ("a member", the
     role's `key`, or "a workspace role") rather than omitting the
     activity row.
9. Return the updated workspace + both memberships.

Both handlers use `recordActivity(repos, …)` inside the transaction so
the rows commit together.

Both mutations also inherit the central workspace deactivation guard
from [0015-workspace-deactivation-and-deletion.md](0015-workspace-deactivation-and-deletion.md).
`leaveWorkspace` and `transferWorkspaceOwnership` reject on
deactivated workspaces through `requireWorkspacePermission`'s default
behavior; they do not pass `allowDeactivated: true` and do not need
per-mutation deactivation checks.

### Dashboard GraphQL documents

Under `apps/dashboard/src/graphql/`:

- `mutations/leave-workspace.ts`
- `mutations/transfer-workspace-ownership.ts`

Hooks live under `apps/dashboard/src/modules/workspaces/members/api/`
(`use-leave-workspace`, `use-transfer-workspace-ownership`). The
Settings Danger Zone component (`danger-zone-section.tsx`) is the
sole consumer; it also reuses
`apps/dashboard/src/modules/workspaces/members/api/use-workspace-members`
to load the member list for the Transfer target select and the
`activeOwnerCount` used by `canLeaveWorkspace`. Both hooks refetch
`AppBootstrapQuery` (`network-only`) after success so the workspace
switcher and the caller's role flip immediately. `useLeaveWorkspace`
awaits the bootstrap refetch before returning the navigation target
so the Settings page can navigate after the cache is up to date.

## Permissions

Backend authorization is mandatory.

| Action | Permission key | Scope | Notes |
|---|---|---|---|
| `leaveWorkspace` | authenticated session + active workspace membership in target workspace | workspace | no permission key; last-owner protection applies; cascade-removes event memberships |
| `transferWorkspaceOwnership` | authenticated session + active Owner-system-role membership in `workspaceId` | workspace | resolver verifies caller membership in `workspaceId` FIRST; non-member or wrong-workspace ids return `NOT_FOUND` (not `FORBIDDEN`); target must be active in `workspaceId`, not already Owner, not the caller; demote-to role must be a non-Owner workspace-scope role (system role allowed; custom role must have `workspace_id = workspaceId`); deleted roles treated as missing |

No new permission keys are introduced.

Self-lockout / canonical protections:

- `leaveWorkspace` enforces last-Owner protection identically to
  `removeWorkspaceMember`.
- `transferWorkspaceOwnership` cannot leave the workspace without an
  Owner (the new Owner is set in the same transaction).
- Both mutations cascade-remove event memberships of the affected
  membership(s) where appropriate.

## Activity Log

Per [docs/domains/activity.md](../domains/activity.md), this spec adds
two canonical types:

- **`workspace.member_left`** — target: `workspace_member`. Metadata:
  `{ cascaded_event_memberships: <int> }`. Recorded by `leaveWorkspace`.
- **`workspace.ownership_transferred`** — target: `workspace`.
  Metadata:
  ```json
  {
    "from_membership_id": "<uuid>",
    "to_membership_id": "<uuid>",
    "demoted_to_role_id": "<uuid>"
  }
  ```
  Recorded by `transferWorkspaceOwnership`. The two underlying
  `workspace.member_role_changed` rows are also written so per-member
  history remains accurate.

The activity domain doc must be amended to list these types (see
Required Amendments).

Metadata constraints (per [activity.md §Security Rules](../domains/activity.md)
and [CONVENTIONS.md §Activity Conventions](../ai/CONVENTIONS.md)):

- Never include raw tokens, hashes, passwords, secrets, raw URLs,
  storage keys, cookies, or authorization headers.
- Field-change deltas use `{ field: { from, to } }`.
- Activity creation runs in the same transaction as the state change.

## File Handling, If Relevant

Not applicable.

## Token/Code Handling, If Relevant

Not applicable.

## Validation Rules

`leaveWorkspace`:

- `workspaceId`: required UUID.
- The caller must have an active workspace membership in that
  workspace (no permission key required for self-leave).
- Last-owner protection rejects with `FORBIDDEN` + the canonical
  sentence "A workspace must always have at least one active Owner."
  (the dashboard appends " Transfer ownership first." in the
  leave-specific UI). No new error code is introduced.

`transferWorkspaceOwnership`:

- `workspaceId`: required UUID.
- `targetMembershipId`: required UUID. `NOT_FOUND` if missing,
  `status='removed'`, or `targetMembership.workspaceId !== workspaceId`.
  `INVALID_INPUT` if already Owner or equal to the caller's membership
  id.
- `demoteCallerToRoleId`: required UUID. `NOT_FOUND` if missing,
  `deleted_at IS NOT NULL`, or a custom role with
  `workspace_id IS NOT NULL AND workspace_id !== workspaceId`. Deleted
  roles are treated as unavailable and indistinguishable from missing
  roles. `INVALID_INPUT` if `scope !== 'workspace'` or it is the Owner
  system workspace role.
- Caller must hold the Owner system workspace role in `workspaceId`;
  otherwise `FORBIDDEN` ("Only Owner can manage Owner memberships."),
  but only after caller membership in `workspaceId` is confirmed (a
  non-member of `workspaceId` returns `NOT_FOUND`, never `FORBIDDEN`,
  to prevent workspace-id enumeration).

Failure modes (mapped to `members.errors.*`):

- `FORBIDDEN` + "A workspace must always have at least one active
  Owner." → toast keyed `members.errors.lastOwnerProtected`.
- `FORBIDDEN` + "Only Owner can manage Owner memberships." → toast
  keyed `members.errors.ownerTargetProtected`.
- `NOT_FOUND` (caller has no active membership in supplied
  `workspaceId`; target membership missing, removed, or
  cross-workspace; demote role missing, deleted, or cross-workspace) →
  toast keyed `members.errors.memberNotFound` (target) or
  `members.errors.roleInvalid` (role). Deleted roles are treated as
  unavailable and indistinguishable from missing.
- `INVALID_INPUT` (demote role wrong scope / demote role is Owner /
  target already Owner / target is caller) → toast keyed
  `members.errors.roleInvalid` or
  `members.errors.transferOwnership.targetAlreadyOwner` /
  `members.errors.transferOwnership.selfTarget`.

No new error codes are introduced. The dashboard `member-error-map.ts`
extends its existing string-match table with entries for the two
canonical sentences.

## State Transitions

`workspace_memberships`:

- `active → removed` via `leaveWorkspace` (in addition to the existing
  `removeWorkspaceMember` path). Final, identical semantics.
- `workspace_memberships.role_id` swap via
  `transferWorkspaceOwnership`. No status change.

`event_memberships`:

- Caller's `event_memberships` cascade-removed by `leaveWorkspace`,
  same as `removeWorkspaceMember`.
- `transferWorkspaceOwnership` does not touch `event_memberships`.

No new states are introduced.

## UI Notes

### Workspace Settings — Danger Zone

Lives on `/$workspaceSlug/settings`, inside the Danger Zone panel
introduced by [0005-workspace-settings.md](0005-workspace-settings.md)
and extended by this spec.
Implemented in
`apps/dashboard/src/modules/workspaces/settings/components/danger-zone-section.tsx`.
The panel renders up to three rows in this order:

1. **Transfer ownership** (visible only to Owner-system-role callers).
2. **Leave workspace** (visible to every active member).
3. **Deactivate workspace** (Owner-only reversible flow owned by 0015).

#### Transfer ownership row

- Visibility predicate (Owner-only):
  `shouldShowWorkspaceSettingsTransferOwnership(caller.role.key)` —
  true iff `caller.role.key === "owner"`.
- Button label: `workspaceSettings.dangerZone.transfer.button`
  ("Transfer ownership"). Icon: `CrownIcon` (lucide). Outline button
  styled as destructive on hover (matches Settings danger-row pattern).
- Helper copy below the button shows one of (in priority order):
  - loading (`workspaceSettings.dangerZone.transfer.loading`) while
    member or workspace-role queries are pending on first load;
  - member-load failure (`…transfer.memberLoadFailed`) or role-load
    failure (`…transfer.roleLoadFailed`) on query error;
  - empty state (`…transfer.noEligibleTarget`) when
    `selectTransferOwnershipTargets(members, viewer.id)` returns `[]`;
  - default (`…transfer.helper`).
- Button is disabled while loading, on error, or when no eligible
  target exists.
- Clicking opens `TransferOwnershipSettingsDialog`
  (`apps/dashboard/src/modules/workspaces/settings/components/transfer-ownership-settings-dialog.tsx`)
  with:
  - Title: `workspaceSettings.dangerZone.transfer.dialog.title`
    ("Transfer workspace ownership?").
  - **New Owner select** (label
    `workspaceSettings.dangerZone.transfer.dialog.targetLabel` —
    "New Owner"). Options come from
    `selectTransferOwnershipTargets(members, viewer.id)` — active
    members in the workspace whose role is not the Owner system role
    and who are not the caller. Empty state copy:
    `workspaceSettings.dangerZone.transfer.dialog.noEligibleTarget`.
  - **Your new role select** (label
    `members.detail.transferOwnership.dialog.demoteLabel` —
    "Your new role"). Default: Admin system workspace role. Fallback
    chain (defensive; Admin is always seeded in healthy databases):
    first non-Owner workspace-scope role. If no eligible role exists,
    inline `AlertMessage` keyed
    `members.detail.transferOwnership.dialog.noEligibleRole`
    ("No eligible role to assume. Create a workspace role first.")
    with Confirm disabled.
  - Body copy: `members.detail.transferOwnership.dialog.body`
    ("You will become {roleName}. {targetName} will become the new
    Owner of {workspaceName}. Only the new Owner can transfer
    ownership back.").
  - Confirm button: `members.detail.transferOwnership.dialog.confirm`
    ("Transfer ownership"), destructive style.
  - Focus order: target select → role select → Cancel (default focus)
    → Transfer (not auto-focused).
- On confirm, fires `transferWorkspaceOwnership(workspaceId,
  targetMembershipId, demoteCallerToRoleId)`, refetches members + the
  workspace-role list + `AppBootstrapQuery` (so the caller's role
  flips Owner → demoted role immediately in the shell).
- Success toast: `members.detail.transferOwnership.success`
  ("Workspace ownership transferred.").

#### Leave workspace row

- Visible to every active member of the workspace (no permission
  gating).
- Button label: `workspaceSettings.dangerZone.leave.button`
  ("Leave workspace"). Icon: `DoorOpenIcon` (lucide). Outline button
  styled destructive on hover.
- Helper copy below the button shows one of (in priority order):
  - checking-owners (`…leave.checkingOwners`) while the active-owner
    count is loading on Owner callers;
  - owner-check failure (`…leave.ownerCheckFailed`) on query error;
  - last-owner disabled (`…leave.lastOwnerDisabled` — "Transfer
    ownership or add another Owner before leaving this workspace.")
    when `canLeaveWorkspace({ callerIsOwner, activeOwnerCount })`
    returns `{ enabled: false, reason: "last-owner" }`;
  - default (`…leave.helper`).
- Button is disabled while loading, on owner-check error, or when
  last-owner protection would block. The disabled helper text is
  associated via `aria-describedby` on the button.
- Clicking opens `LeaveWorkspaceDialog`
  (`apps/dashboard/src/modules/workspaces/members/components/leave-workspace-dialog.tsx`,
  shared component) with:
  - Title: `members.detail.leaveWorkspace.confirm.title`
    ("Leave {workspaceName}?").
  - Body: `members.detail.leaveWorkspace.confirm.body` ("You'll lose
    access to this workspace and its events. Historical activity
    remains visible. Rejoining requires a new invitation.").
  - Confirm: `members.detail.leaveWorkspace.confirm.confirm`
    ("Leave workspace"), destructive style. Not auto-focused; Cancel
    is default-focused.
- On confirm, fires `leaveWorkspace(workspaceId)`. The hook
  `useLeaveWorkspace` awaits `AppBootstrapQuery` (`network-only`)
  before returning a `navigationTarget`. The Settings page then
  redirects to that target (`/workspaces` or `/workspaces/new` if no
  other memberships remain) so the workspace switcher never shows the
  now-removed workspace.
- Success toast: `members.detail.leaveWorkspace.success` ("You left
  the workspace.").

#### Deactivate workspace row

Owner-only reversible deactivation flow; behavior owned by
[0015-workspace-deactivation-and-deletion.md](0015-workspace-deactivation-and-deletion.md).
0014 only ensures the Transfer + Leave rows appear above it in the
same panel.

#### Member detail drawer (unchanged by this spec)

The member detail drawer continues to render the existing self-row
behavior from 0006: the workspace-role select is disabled on self and
the Remove member control is disabled on self with helper copy
`members.remove.selfDisabled`. 0014 does not add Leave or Transfer
affordances inside the drawer. The user-facing path to "leave this
workspace" or "transfer ownership" is the Settings Danger Zone.

#### Workspace shell UserMenu (unchanged by this spec)

The `UserMenu` keeps its existing items (Account, Sign out). 0014
adds no entry to the UserMenu. This avoids duplicating destructive
workspace-level actions across two surfaces and matches the
convention that workspace-scoped destructive actions live on the
workspace settings surface.

### Loading, empty, error

- **Loading**: confirm dialog buttons disable while the mutation is in
  flight.
- **Error**: destructive toasts for each documented error code;
  inline helper copy for the last-Owner block.

### Mobile

- Confirm dialogs become bottom sheets per the existing pattern.

### Keyboard and focus

- Confirm dialogs trap focus and Escape behaves as Cancel.
- The Leave / Transfer destructive buttons are not auto-focused (the
  Cancel button is) to avoid accidental Enter activation.

### Accessibility

- The Settings Danger Zone Transfer and Leave buttons inherit the
  `Button` primitive's destructive styling. Destructive nature is
  conveyed visually (color, container) — no additional ARIA wording
  is added.
- The disabled-state helper copy for both rows
  (`workspaceSettings.dangerZone.leave.lastOwnerDisabled`,
  `workspaceSettings.dangerZone.transfer.noEligibleTarget`,
  `…transfer.memberLoadFailed`, `…transfer.roleLoadFailed`,
  `…transfer.loading`, `…leave.checkingOwners`,
  `…leave.ownerCheckFailed`) is associated via `aria-describedby` on
  the disabled button so screen readers announce why the action is
  unavailable.

### i18n

The canonical sentence "A workspace must always have at least one
active Owner." already exists three times in
`packages/i18n/src/locales/en/members.ts` and is reused unchanged.
Likewise "Only an Owner can manage Owner members."
(`members.errors.ownerTargetProtected`) is reused unchanged. New keys
land in two namespaces: `workspaceSettings.dangerZone.*` for the
Settings rows (button labels, helper copy, dialog title for transfer)
and `members.detail.{leaveWorkspace,transferOwnership}.*` for the
shared dialog internals (body copy, demote-role label, error toasts,
success toasts, activity labels).

- New keys under `workspaceSettings.dangerZone.*` (lives in
  `packages/i18n/src/locales/en/workspace-settings.ts`):
  - `workspaceSettings.dangerZone.title` ("Danger zone")
  - `workspaceSettings.dangerZone.transfer.label`
    ("Transfer ownership")
  - `workspaceSettings.dangerZone.transfer.helper` (default helper)
  - `workspaceSettings.dangerZone.transfer.loading` (loading state)
  - `workspaceSettings.dangerZone.transfer.memberLoadFailed`
  - `workspaceSettings.dangerZone.transfer.roleLoadFailed`
  - `workspaceSettings.dangerZone.transfer.noEligibleTarget`
  - `workspaceSettings.dangerZone.transfer.button`
    ("Transfer ownership")
  - `workspaceSettings.dangerZone.transfer.dialog.title`
    ("Transfer workspace ownership?")
  - `workspaceSettings.dangerZone.transfer.dialog.targetLabel`
    ("New Owner")
  - `workspaceSettings.dangerZone.transfer.dialog.noEligibleTarget`
  - `workspaceSettings.dangerZone.leave.label` ("Leave workspace")
  - `workspaceSettings.dangerZone.leave.helper`
  - `workspaceSettings.dangerZone.leave.checkingOwners`
  - `workspaceSettings.dangerZone.leave.ownerCheckFailed`
  - `workspaceSettings.dangerZone.leave.lastOwnerDisabled`
    ("Transfer ownership or add another Owner before leaving this
    workspace.")
  - `workspaceSettings.dangerZone.leave.button` ("Leave workspace")
- New keys under `members.detail.leaveWorkspace.*` (dialog internals):
  - `members.detail.leaveWorkspace.confirm.title`
    ("Leave {workspaceName}?")
  - `members.detail.leaveWorkspace.confirm.body` ("You'll lose access
    to this workspace and its events. Historical activity remains
    visible. Rejoining requires a new invitation.")
  - `members.detail.leaveWorkspace.confirm.confirm` ("Leave workspace")
  - `members.detail.leaveWorkspace.success` ("You left the workspace.")
- New keys under `members.detail.transferOwnership.*` (dialog
  internals shared by the Settings transfer dialog):
  - `members.detail.transferOwnership.dialog.body` (parameterized
    sentence)
  - `members.detail.transferOwnership.dialog.demoteLabel`
    ("Your new role")
  - `members.detail.transferOwnership.dialog.confirm`
    ("Transfer ownership")
  - `members.detail.transferOwnership.dialog.noEligibleRole`
  - `members.detail.transferOwnership.success`
- New keys under `members.errors.*`:
  - `members.errors.transferOwnership.targetAlreadyOwner`
  - `members.errors.transferOwnership.selfTarget`
- New activity labels under `members.activity.*`:
  - `members.activity.workspaceMemberLeft` ("Left the workspace")
  - `members.activity.workspaceOwnershipTransferred`
    ("Transferred workspace ownership")

Keys explicitly NOT added (use the existing canonical key, or do not
apply at all):

- `members.errors.lastOwnerProtected.leave` — reuse
  `members.errors.lastOwnerProtected`.
- `members.errors.ownerTargetProtected.transfer` — reuse
  `members.errors.ownerTargetProtected`.
- `shell.userMenu.leaveWorkspace` — the UserMenu is not touched by
  this spec; no shell-namespace keys are introduced.

## Test Plan

### Backend integration (`apps/api/src/modules/workspaces/members/`)

- `leaveWorkspace` removes the caller's membership and records
  `workspace.member_left` with the cascaded event-membership count.
- `leaveWorkspace` cascade-removes the caller's `event_memberships`.
- `leaveWorkspace` rejects with `FORBIDDEN` and the canonical sentence
  "A workspace must always have at least one active Owner." when the
  caller is the only active Owner.
- `leaveWorkspace` succeeds for an Admin caller and rejects for an
  unauthenticated caller.
- `leaveWorkspace` does not revoke the caller's auth session.
- `transferWorkspaceOwnership` swaps roles atomically, records the
  three activity rows in one transaction, and returns both updated
  memberships.
- `transferWorkspaceOwnership` rejects when the caller is not an
  Owner.
- `transferWorkspaceOwnership` rejects when the target is missing,
  removed, in a different workspace, or already an Owner.
- `transferWorkspaceOwnership` rejects when `demoteCallerToRoleId` is
  an event-scope role, a deleted role, or the Owner role.
- Workspace isolation: the mutations cannot operate on memberships
  from other workspaces.

### Backend unit

- Last-Owner protection helper rejects when the caller's leave would
  drop the count to zero; allows otherwise.
- Owner-target helper still rejects non-Owner callers on
  `transferWorkspaceOwnership`.

### Dashboard pure-helper unit

- Leave-decision helper: given memberships count + caller's
  Owner-status, returns `{ enabled: boolean, reason?: string }`.
- Transfer-payload helper: given UI selections, produces the mutation
  payload with the correct role IDs.
- Error mapper: documented error codes map to documented i18n keys.

### Manual preview checklist

- Non-Owner Admin opens `/$workspaceSlug/settings`, scrolls to Danger
  zone, clicks **Leave workspace** → confirm dialog opens, confirms →
  membership is removed, dashboard refetches bootstrap, navigates to
  `/workspaces`.
- Non-Owner Viewer same flow → same result. Viewer is gated only by
  "active membership", not any permission key.
- Owner caller, multiple Owners present: clicks **Leave workspace** →
  confirm → leaves successfully; remaining workspace still has at
  least one Owner.
- Owner caller, sole Owner: **Leave workspace** button is disabled,
  helper copy reads
  `workspaceSettings.dangerZone.leave.lastOwnerDisabled`
  ("Transfer ownership or add another Owner before leaving this
  workspace."), `aria-describedby` wired.
- Owner caller transfers ownership to a Viewer (target select +
  demote-self-to-Admin) → both memberships update; three activity
  rows (`workspace.ownership_transferred` + 2× `member_role_changed`)
  written in one transaction; caller's UI re-renders with Admin
  permissions (Settings page itself becomes editable as Admin and the
  Transfer row disappears from the Danger Zone because
  `shouldShowWorkspaceSettingsTransferOwnership` now returns false).
- Non-Owner caller (Admin, Viewer, etc.) on the Settings page: the
  Transfer ownership row is NOT visible. Only the Leave workspace row
  is present.
- Owner caller in a workspace with no eligible non-Owner active
  members: the Transfer button is disabled and the helper copy reads
  `workspaceSettings.dangerZone.transfer.noEligibleTarget`.
- Activity feed (after 0013 ships): both `workspace.member_left` and
  `workspace.ownership_transferred` rows render with the documented
  metadata. The per-member activity tab from 0006 also shows these
  rows for the affected memberships.

### Acceptance Criteria

1. `leaveWorkspace(workspaceId)` removes the caller's active
   membership, cascade-removes their event memberships, and records
   `workspace.member_left` with the canonical summary string and
   metadata `{ cascaded_event_memberships: <int> }`.
2. `leaveWorkspace` rejects with `FORBIDDEN` + "A workspace must
   always have at least one active Owner." when the caller is the
   only active Owner.
3. `transferWorkspaceOwnership` atomically swaps the Owner role and
   the caller's role, recording the three documented activity rows
   (`workspace.ownership_transferred` + 2× `workspace.member_role_changed`)
   in a single transaction.
4. The Owner caller cannot use `transferWorkspaceOwnership` to demote
   to the Owner system workspace role (no-op rejection,
   `INVALID_INPUT`) or to a non-existent / event-scope / deleted role.
5. The Workspace Settings Danger Zone renders a **Leave workspace**
   row visible to every active member, with disabled state + helper
   copy when last-owner protection blocks; and a **Transfer
   ownership** row visible only to Owner-system-role callers, with
   disabled state + helper copy when no eligible target exists.
6. The member detail drawer and the workspace shell UserMenu are
   **not** modified by this spec. The drawer's existing self-row
   behavior from 0006 (disabled Remove + role select on self) is
   unchanged. The UserMenu still renders Account + Sign out only.
7. Workspace isolation is enforced server-side: neither mutation can
   operate on memberships from another workspace. Specifically, a
   caller with no active membership in `workspaceId` receives
   `NOT_FOUND` (not `FORBIDDEN`) — see the C3 enumeration-safety
   rule in §Decisions Applied.
8. Activity metadata for both new types never contains tokens,
   hashes, raw URLs, storage keys, passwords, or secrets.
9. New copy is localized under `workspaceSettings.dangerZone.*` (for
   the Settings rows) and `members.detail.{leaveWorkspace,
   transferOwnership}.*` (for the dialog internals + errors +
   activity labels) in `@runsheet/i18n`. No `shell.*` keys are
   added.
10. The activity domain doc lists the two new types and 0006 / 0001
    documents point at this spec for the explicit transfer flow and
    self-leave behavior.

## Required Amendments to Existing Docs

- **`docs/specs/0001-core-foundation.md`**:
  - §Non-Goals: retire the bullet "A 'leave workspace' self-removal
    mutation." — it is now implemented by 0014. Replace with a pointer
    to 0014.
  - §Deferred (or equivalent "Future" enumeration): same update.
- **`docs/specs/0005-workspace-settings.md`** §Danger zone: the
  Danger zone panel gains a Transfer ownership row (Owner-only) and a
  Leave workspace row (every active member), both rendered above the
  0015-owned Deactivate workspace row. 0005's structure and identity-
  row patterns are unchanged; only the Danger zone gains rows.
- **`docs/specs/0006-workspace-members-and-invitations.md`**:
  - §Non-Goals: the "Self-removal / 'leave workspace'" bullet is
    replaced by a pointer to 0014.
  - §Non-Goals: the "Dedicated ownership-transfer mutation" bullet is
    replaced by a pointer to 0014.
  - §Open Questions: the "Ownership transfer flow" bullet is moved to
    a resolved note (or removed) referencing 0014.
  - §Design References: the "Transfer ownership before removing this
    member" line referenced as helper copy only is updated to reflect
    the new dedicated flow.
  - §Acceptance Criteria 11: tweak wording — the backend
    `removeWorkspaceMember` still rejects self-target unconditionally;
    the user-facing "leave this workspace" affordance lives on the
    Workspace Settings Danger Zone introduced by 0014, NOT on the
    member detail drawer.
- **`docs/specs/0009-user-account-and-profile.md`**: no change. 0014
  does not modify the UserMenu. An earlier draft proposed a Leave
  entry between Account and Sign out; that placement was rejected in
  favor of the Settings Danger Zone before implementation. If 0009
  was previously amended with a note about a 0014 UserMenu entry,
  that note must be removed.
- **`docs/specs/0013-workspace-activity-feed.md`** (conditional —
  apply only if the file exists at amendment time): §Promoted helpers
  — the new shared `activityTypeLabel` and `activityTypeIcon` maps
  gain entries for `workspace.member_left` and
  `workspace.ownership_transferred`. If 0013 has not shipped yet, the
  per-member activity tab labels (already in `members.activity.*`)
  cover the rendering until 0013 lands.
- **`docs/domains/workspaces.md`**:
  - §Removing Members: add a sentence noting that members may also
    remove themselves via `leaveWorkspace`, with last-owner protection.
  - §Activity History: add "Member left" and "Ownership transferred"
    entries.
- **`docs/domains/users-roles-and-permissions.md`**:
  - §Owner: replace "Ownership transfer should be explicit." with a
    sentence pointing to 0014 and the dedicated mutation.
  - §Membership Removal: note that a member can also remove themselves
    via `leaveWorkspace`.
  - §Activity Log: add `workspace.member_left` and
    `workspace.ownership_transferred` to the suggested entries.
- **`docs/domains/activity.md`** §Workspace Activity catalog: insert
  `workspace.member_left` near `workspace.member_removed`; insert
  `workspace.ownership_transferred` near `workspace.member_role_changed`.
  Note that `workspace.ownership_transferred` is unique among
  `workspace.member_*` types in targeting `workspace` (not
  `workspace_member`).

## Open Questions

- **Optional email notification.** Should the new Owner receive an
  email when ownership transfers? Depends on
  [0010-transactional-email-infrastructure.md](0010-transactional-email-infrastructure.md);
  deferred.
- **Optional reason capture on `leaveWorkspace`.** A free-text reason
  could be useful for product feedback; deferred.
- **Optional cool-off period** before the previous Owner loses access
  (e.g. 24 hours). Deferred; current behavior is immediate.
- **Per-event role review at transfer time.** Should the new Owner
  inherit the previous Owner's event memberships? Current decision: no
  — event memberships are independent and the new Owner already has
  workspace-wide event permissions via the Owner workspace role.

## Rollout/Migration Notes

- **No migrations.** `activity_log.type` and `activity_log.target_type`
  are plain `text` columns; the two new activity types do not require
  a migration.
- **No new error codes.** The dashboard `member-error-map.ts` extends
  its existing string-match table for the two canonical sentences;
  no `ApiError` type changes.
- **Backwards compatibility.** The existing Owner-on-Owner role-change
  pattern still works through `updateWorkspaceMemberRole` for callers
  not using the new flow. The dashboard switches the UI affordance to
  `transferWorkspaceOwnership`, but legacy clients (none today) would
  still function. A future hardening spec may choose to forbid Owner
  promotion via `updateWorkspaceMemberRole` once the new flow is the
  only path — deferred.
- **Activity summaries.** Both new types compose summaries at write
  time per `docs/domains/activity.md §Generating Summary Text`. Falls
  back to stable generic labels when display names are not available
  in the transaction's already-loaded rows; never omits the activity
  row to avoid extra non-transactional lookups.
- **i18n.** Add the new keys under `members.*` and `shell.*` listed
  above. Reuse the existing canonical-sentence keys
  (`members.errors.lastOwnerProtected`,
  `members.errors.ownerTargetProtected`) for the last-owner and
  Owner-target toasts; no parallel `.leave` / `.transfer` variants.
- **No feature flag required.**
- **Status workflow.** This spec returns to `approved` once the
  D-series edits land (this commit).

Before event dashboards? **No.** This spec closes long-standing
open questions in 0006 but is not on the critical path for event
dashboards. Recommended to ship after the Account hub (0009) and
before workspace deactivation (0015), because ownership transfer is a
prerequisite for last-Owner-blocked leaves and for any future
workspace-deactivation flow that wants to require an explicit successor.
