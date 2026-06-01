# 09. Assign user from role detail

## Goal

Wire the "+ Assign user" sub-dialog from the Assigned users tab.
Workspace-scope roles assign via `updateWorkspaceMemberRole` (from 0001 /
wired by 0006). Event-scope roles assign via `grantEventMembership` (from
0001 / wired by 0006). No new mutations are introduced.

## Context

[0007-workspace-roles-and-permissions.md §Assign user flow](../../specs/0007-workspace-roles-and-permissions.md)
defines the sub-dialog and the backend protections. The mutations and
their dashboard hooks already live in 0006 (Task 03 of that directory);
this task **reuses** them rather than re-introducing them.

## Dependencies

- 08 assigned-users-tab (the "+ Assign user" button placeholder exists).
- 0006 workspace-members-and-invitations Task 03 — the dashboard hooks
  `useUpdateWorkspaceMemberRole` and `useGrantEventMembership`.
- 0001 core foundation: the mutations.

## Scope

- Wire the click handler on the "+ Assign user" element rendered by
  Task 04 and unhidden / enabled by Task 08. This task introduces the
  sub-dialog component itself and binds it to the trigger's click
  handler. Visibility / enable rules remain owned by Task 08; this task
  does not change them.
- Permission-aware affordance:
  - Workspace-scope role: hidden without `workspace.members.update`.
  - Event-scope role: hidden without `event.members.manage` on at least
    one event in the workspace.
- Sub-dialog contents:
  - For a **workspace-scope role**:
    - Combobox of workspace members not yet on this role. Source is the
      active workspace's member list (reuse 0006's
      `useWorkspaceMembers`). Filter out members whose current
      workspace role id matches the target role id.
    - Submit calls `updateWorkspaceMemberRole(memberId, roleId)` (from
      0006's hook).
  - For an **event-scope role**:
    - Combobox of workspace members (reuse 0006's `useWorkspaceMembers`).
    - Combobox of events in the workspace (reuse the existing workspace
      events query introduced by 0001 / 0002).
    - Submit calls `grantEventMembership({ workspaceMembershipId,
      roleId, eventId })`.
- On success, refetch the role detail (so the assigned-users list and
  count update) and close the sub-dialog with a localized success toast.
- Error mapping:
  - For workspace-scope role assign (delegates to 0006 hook's mapping):
    `role_invalid_scope`, `role_deleted`, `last_owner_protected`,
    `owner_target_protected`, `permission_denied`, unknown.
  - For event-scope role assign: role wrong scope, deleted event, event
    in different workspace, duplicate `(workspace_membership_id,
    event_id, role_id)`, `permission_denied`, unknown.
- The sub-dialog matches the design's modal pattern (not a drawer).

## Non-scope

- New mutations. The spec is explicit: this surface reuses existing
  mutations.
- The Assigned users tab list / pagination — Task 08.
- The Permissions editor — Task 07.
- Delete / restore — Task 10.
- The member detail drawer in 0006 — owned by 0006.

## Implementation Notes

- The Owner workspace-role hiding pattern is the same as 0006's invite
  dialog. For workspace-scope assign, the role's id is the target;
  Owner-target protection happens server-side on every call. The UI
  must still permit selecting the Owner role only when the caller is
  Owner; this aligns with 0006's existing permission-aware UI.
- For event-scope assign, the role is already determined (the role
  detail is the target). The dialog only collects the member + event
  pair.
- Member combobox should exclude members whose workspace membership
  status is not `active`. This filtering is convenience only; the
  backend remains authoritative.
- Sub-dialog opens as local component state on the Assigned users tab
  route (`/:workspaceSlug/settings/roles/:roleId/assigned-users`). Do
  not introduce a new search parameter or a nested child route just for
  the dialog — the dialog is transient UI on top of the tab.
- Reuse the existing `@runsheet/ui` `Dialog` primitive with focus trap
  and Escape-to-close.

## Likely Files / Modules

- `apps/dashboard/src/modules/workspaces/roles/components/assign-user-dialog.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/roles/components/role-detail-assigned-users-tab.tsx`
  (wire the "+ Assign user" trigger to the dialog)
- Reuse 0006 hooks: `useUpdateWorkspaceMemberRole`,
  `useGrantEventMembership`, `useWorkspaceMembers`.

## Acceptance Criteria

- A user with `workspace.members.update` can assign a workspace member
  to a workspace-scope role; the call is `updateWorkspaceMemberRole`.
- A user with `event.members.manage` on the chosen event can grant a
  workspace member an event membership on an event-scope role; the call
  is `grantEventMembership`.
- No new mutations are introduced.
- The "+ Assign user" button is hidden when the role is soft-deleted.
- The Owner workspace-role assign is permitted only when the caller is
  Owner (the role select / hidden role rules from 0006 apply).
- On success, the role detail refetches and the dialog closes with a
  success toast.
- Error codes map to localized destructive toasts and field-level
  errors per the documented mapping.

## Test Expectations

Per [operating-manual.md §13](../../dev/operating-manual.md) and
[`apps/dashboard/CLAUDE.md`](../../../apps/dashboard/CLAUDE.md), dashboard
tests are Vitest `*.test.ts` only: pure-logic helpers, hooks, decision
helpers, and error mapping co-located beside the helper. Do not add
`*.test.tsx`, React Testing Library, jsdom, route integration tests, or
MSW. Destructive-safety, security-gating, and partial-failure recovery
verification happens in the preview workflow.

- **Vitest unit (logic only — covered by Task 13)**:
  - Workspace-member combobox filter: excludes members whose current
    workspace role id equals the target role id (for workspace-scope
    assignment).
  - Aliasing test confirming 0007 reuses 0006's
    `useUpdateWorkspaceMemberRole` and `useGrantEventMembership` error
    mappers (no divergent key spelling).
- **Manual verification (preview workflow)**:
  - Workspace-scope role Assign user calls
    `updateWorkspaceMemberRole`.
  - Event-scope role Assign user calls `grantEventMembership` with an
    event id.
  - Soft-deleted roles: "+ Assign user" button is hidden.
  - `permission_denied` and duplicate-event-membership errors surface
    via the documented destructive toast / field error.

## Permission / Security Notes

- Backend authorization is mandatory: both delegated mutations enforce
  their permission keys server-side. The UI mirrors but is not
  authoritative.
- Workspace isolation is enforced server-side. The slug is a routing
  convenience.
- Permission checks fail closed.
- Last-owner protection and Owner-target protection live in the
  membership layer (per 0001) and are enforced on
  `updateWorkspaceMemberRole`; this task does not add additional
  guards.
- The custom event-role validator on the backend rejects assigning a
  workspace role through this path; the UI never offers that pairing.
- Activity metadata denylist applies.

## Activity Logging Notes

- Workspace-scope role assign emits `workspace.member_role_changed`
  with `{ role_id: { from, to } }` metadata. Owned by 0006 / the
  resolver.
- Event-scope role assign emits `event.membership_granted` with
  `{ workspace_membership_id, role_id, event_id }`. Owned by 0006 / the
  resolver.
- The dashboard does not write activity directly.

## Handoff Notes

- Task 13 covers the assertion set above.
- Task 11 finalizes locale strings for dialog copy.
