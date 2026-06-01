# Workspace Invitation Event Grants

## Status

shipped

## Audit notes (2026-05-21)

- Final status: `shipped`.
- Evidence: `workspace_invitations.event_grants` JSONB column with
  `jsonb_typeof = 'array'` check at
  `apps/api/src/db/schema/workspace-invitations.ts`;
  `InviteWorkspaceMemberInput.eventGrants`,
  `WorkspaceInvitation.eventGrants`, and
  `WorkspaceInvitation.eventAccessSummary` in
  `apps/api/schema/workspace.schema.graphql`; validation +
  materialization at
  [apps/api/src/modules/workspaces/invitations/event-grants.ts](../../apps/api/src/modules/workspaces/invitations/event-grants.ts)
  with extensive coverage in `event-grants.integration.test.ts` and
  pure unit test `event-grants.test.ts`; dashboard invite dialog,
  drawer, and helpers under
  `apps/dashboard/src/modules/workspaces/invitations/` with tests
  `invite-event-grant-draft.test.ts`,
  `invite-event-grant-payload.test.ts`,
  `build-grant-replacement-payload.test.ts`,
  `classify-invitation-event-grant.test.ts`,
  `invite-error-map.test.ts`.
- Remaining gaps: none material.

## Context

[0001-core-foundation.md](0001-core-foundation.md) and
[0006-workspace-members-and-invitations.md](0006-workspace-members-and-invitations.md)
specify that a workspace invitation assigns exactly one workspace role and that
event memberships are granted separately by `grantEventMembership` after the
invitee accepts. The intent was to keep invitation acceptance atomic at the
workspace level and to let event access be added later.

After 0006 shipped, the product extended the invitation surface so that the
inviter can also attach one or more event memberships to the invitation at
invite time, and have those event memberships materialize automatically when
the invitee accepts. The change has already landed in code:

- `workspace_invitations.event_grants` is a JSONB array column
  (`WorkspaceInvitationEventGrant[]`) backed by a check constraint
  enforcing `jsonb_typeof(event_grants) = 'array'`.
- `InviteWorkspaceMemberInput.eventGrants: [InviteWorkspaceMemberEventGrantInput!]`
  is part of the invite mutation.
- `WorkspaceInvitation.eventGrants: [WorkspaceInvitationEventGrant!]!` is
  exposed in SDL.
- `inviteWorkspaceMember` validates each grant (event in same workspace,
  not deleted, caller has `event.members.manage`; role is event-scoped,
  not deleted, matches workspace).
- `acceptWorkspaceInvitation` materializes the grants by calling
  `materializeInvitationEventGrants(repos, …)` inside the same
  transaction that creates the workspace membership.
- `eventAccessSummary` on `WorkspaceInvitation` is exposed so the members
  list and invitation detail can preview the eventual event access before
  the invitee accepts.

The current 0006 spec still says "An invitation only assigns a workspace role.
Event memberships are granted separately." That is now stale. This spec
documents the shipped behavior, reconciles the drift with 0001 and 0006, and
defines the remaining edge cases that the current implementation has not yet
nailed down (granted-event archival, granted-event deletion, granted-role
soft-deletion, granted-event-membership uniqueness against pre-existing
memberships, dashboard invite UI, activity wiring).

This spec introduces no new tables but documents the
`workspace_invitations.event_grants` column. It introduces no new mutations
but documents the existing inputs/outputs and validation rules. It adds one
canonical activity type (`workspace.invitation_event_grant_added` is
explicitly out of scope — see Decisions Applied; per-grant activity is
written at materialization time using existing event types).

Affected personas: Owner and Admin (mutation access; event grants additionally
require `event.members.manage` per event); other workspace roles with the
relevant permissions; external partner contacts must not reach this surface.

## Goals

- Document `workspace_invitations.event_grants` as part of the canonical core
  foundation data model so future specs can rely on it.
- Specify the validation rules that `inviteWorkspaceMember` enforces when
  event grants are supplied, including event scope, role scope, caller
  permission per event, and rejection of duplicates.
- Specify the materialization rules that `acceptWorkspaceInvitation` follows
  to atomically convert validated grants into `event_memberships` rows
  alongside the new workspace membership.
- Specify how grants behave when the referenced event or role state changes
  between invite and accept (event archived, event deleted, role soft-deleted,
  duplicate event membership already exists).
- Specify the revoke/resend semantics for invitations that carry event
  grants.
- Specify the dashboard invite UI: how event grants are added, validated,
  removed, and previewed; how the pending invitation detail surfaces the
  eventual access.
- Define the activity entries written at invite time and at accept time.
- Define the amendments required to 0001 and 0006.
- Specify acceptance criteria and implementation tasks needed to close the
  spec/implementation drift.

## Non-Goals / Out of Scope

- A new "all-events" invitation grant. Workspace-wide event access still
  lives on the workspace role per
  [docs/domains/workspaces.md](../domains/workspaces.md). Inviting an Owner
  or Admin remains the way to give a member every-event access.
- A separate "Resend" dialog with cache pre-fill for pending
  invitations. The pending invitation drawer **is** the canonical edit
  surface. Inline add/remove/role-change in the drawer triggers
  revoke-and-resend through `inviteWorkspaceMember` for each change.
- An invitation event-grant activity type (`workspace.invitation_event_grant_added`)
  per grant. Per-grant activity is written at materialization time as
  `event.membership_granted` (already in the catalog). Per-grant activity at
  invite time is intentionally not introduced; the `workspace.member_invited`
  metadata extends to include a per-grant summary instead.
- A `Query.workspaceInvitationEventGrants` or similar listing query. Grants
  are read through `WorkspaceInvitation.eventGrants`.
- Per-grant cancellation while the invitation is pending. Inviter revokes
  the invitation and resends.
- Portal/external partner-contact event grants. Portal users are not
  workspace members and cannot receive event memberships.
- Backfill of historical invitations. Existing rows default to an empty
  JSONB array; no backfill is required.

## Product Docs Consulted

- [docs/README.md](../README.md)
- [docs/product/mvp.md](../product/mvp.md) §Roles, Permissions, and Event
  Memberships, §Workspaces
- [docs/product/core-flows.md](../product/core-flows.md) §Flow 1, §Flow 2
- [docs/product/glossary.md](../product/glossary.md) — workspace invitation,
  event membership, event member

## Domain Docs Consulted

- [docs/domains/workspaces.md](../domains/workspaces.md) §Workspace
  Invitation, §Inviting Members, §Granting an Event Membership,
  §Security Rules
- [docs/domains/users-roles-and-permissions.md](../domains/users-roles-and-permissions.md)
  §Invitation, §Event Membership, §Granting an Event Membership,
  §Security Rules
- [docs/domains/events.md](../domains/events.md) §Event Member, §Managing
  Event Memberships
- [docs/domains/activity.md](../domains/activity.md) §Workspace Activity,
  §Event Activity, §Security Rules
- [docs/ai/CONVENTIONS.md](../ai/CONVENTIONS.md)
- [docs/dev/operating-manual.md](../dev/operating-manual.md) §4–§5

## Decisions Applied

- **Reuse `workspace_invitations.event_grants` JSONB array.** The shipped
  schema is the canonical storage. No join table is introduced; the
  in-row JSONB matches the invitation lifecycle (revocation removes the
  whole row, acceptance materializes the entire array atomically).
- **Reuse `inviteWorkspaceMember` and `acceptWorkspaceInvitation`.** No new
  mutations. The invite mutation validates grants at invite time; the
  accept mutation materializes grants at accept time.
- **Caller permission per granted event.** Each grant requires the caller
  to hold `event.members.manage` on that specific event at invite time.
  This is the same permission `grantEventMembership` requires for a
  post-accept grant; the invite path uses `requireEventPermission` per
  grant.
- **Event-scope role only.** A grant's `roleId` must reference a role with
  `scope = 'event'` and `deleted_at IS NULL`. Workspace-scope roles in
  `eventGrants` are rejected.
- **Same-workspace events only.** A grant's `eventId` must reference an
  event in the same workspace as the invitation and `deleted_at IS NULL`.
- **Archived events rejected at invite, skipped at accept.** Grants
  targeting an event with `events.status = 'archived'` are rejected at
  invite time the same way deleted events are (the event is not an
  available target). If a granted event becomes archived between invite
  and accept, the grant is silently skipped at materialization. The
  workspace membership still commits.
- **Deduplicate at invite time.** Duplicate `(eventId, roleId)` pairs in
  the input array are rejected with `INVALID_INPUT`.
- **Materialization is best-effort per-grant inside the transaction.** At
  accept time, each grant re-validates **only structural / state**
  invariants (event exists, not deleted, not archived, still in the
  invitation's workspace; role exists, not deleted, scope `event`,
  workspace matches). Grants that no longer satisfy the invariants are
  **skipped silently** and the invitation acceptance still completes. The
  current implementation in `materializeInvitationEventGrants` already
  does most of this. A duplicate `(workspace_membership_id, event_id,
  role_id)` row is treated as success (acceptance is idempotent) and no
  duplicate `event.membership_granted` row is written for the existing
  membership.
- **Accept-time materialization does not re-check the inviter's
  permissions.** The stored, invite-time validated grants are the
  authority. If the inviter loses `event.members.manage` between invite
  and accept, the grants on the in-flight invitation still materialize.
  Revoking the invitation is the way to cancel pending grants.
- **Revocation and resend reuse `revoke-and-resend`.** Per
  [0006-workspace-members-and-invitations.md](0006-workspace-members-and-invitations.md):
  `inviteWorkspaceMember` revokes the prior active invitation for
  `(workspace_id, email)` with reason `superseded_by_resend` and creates a
  new invitation. The new invitation carries the resender's freshly
  validated grants; old grants are discarded with the old row. The
  inviter is responsible for re-supplying any grants they want to keep.
- **Last-owner protection is unaffected.** Event grants attach event roles
  only. The workspace role assignment continues to control Owner status
  and last-owner protection rules.
- **Owner-target protection still applies.** Inviting into the Owner
  system workspace role still requires an Owner caller; the event-grant
  validation rides on the existing workspace-role validation.
- **Expired invitations skip materialization entirely.** Accepting an
  expired invitation is rejected before any membership or grants are
  materialized.
- **Activity at invite time.** The existing `workspace.member_invited`
  activity row extends its metadata to include
  `event_grants: [{ event_id, role_id }]` summarizing the validated
  grants. No per-grant activity is written at invite time. Raw values
  remain non-sensitive (event ids and role ids).
- **Activity at accept time.** Each successfully materialized grant
  records `event.membership_granted` per the catalog in
  [docs/domains/activity.md](../domains/activity.md) §Event Activity. The
  invitation membership-joined activity remains `workspace.member_joined`.
  Grants that are silently skipped at materialization (e.g. event since
  deleted) produce no activity, since no `event_memberships` row was
  created.
- **Dashboard invite UI.** The Invite member dialog gains an optional
  "Event access" section listing per-event grants the inviter is adding.
  The picker shows only events the inviter has `event.members.manage` on;
  the role select lists event-scope roles only. Removing a row before
  submit removes that grant.
- **Pending invitation drawer remains the canonical edit surface.** The
  drawer shows attached grants and allows inline add, remove, and
  role-change. Each inline change calls `inviteWorkspaceMember`, which
  revokes the prior invitation row (`reason = 'superseded_by_resend'`)
  and creates a new one carrying the replacement grants. There is no
  separate Resend dialog in MVP. Valid grants render with a "Will
  receive on accept" affordance; stale grants (event deleted/archived or
  role soft-deleted) render disabled/muted with a "Will not apply"
  badge.
- **Stale grants resolve to the underlying records (Path B).** The
  GraphQL types stay non-null: `WorkspaceInvitationEventGrant.event:
  Event!` and `.role: Role!`. The DataLoaders behind the field resolve
  soft-deleted and archived records as well as active ones. The
  dashboard reads `event.deletedAt`, `event.status`, and `role.deletedAt`
  to classify a grant as stale. No SDL change is required.
- **All copy lives in `@runsheet/i18n` under the existing
  `members.eventAccess.*` namespace.** Sub-keys for the new surfaces
  nest as `members.eventAccess.invite.*` (invite dialog) and
  `members.eventAccess.invitation.*` (pending-invitation drawer
  additions). The pre-existing keys (`members.eventAccess.title`,
  `members.eventAccess.grant`, `members.eventAccess.revoke`,
  `members.eventAccess.none`, etc.) are reused unchanged.

## Data Model Changes

This spec **documents** existing columns and adds no new schema. The
relevant on-disk shape (already shipped, see
`apps/api/src/db/schema/workspace-invitations.ts`):

- `workspace_invitations.event_grants` — `jsonb` NOT NULL DEFAULT
  `'[]'::jsonb`. Element type is
  `{ eventId: string; roleId: string; grantedBy: string; grantedAt: string }`.
- CHECK constraint: `jsonb_typeof(event_grants) = 'array'`.

Invariants (enforced in application code, not the DB):

- Each element references an event in the same workspace as the
  invitation, not deleted, and not archived at invite time.
  Re-validation at accept time may skip stale entries silently
  (including events that became archived after invite).
- Each element's role has `scope = 'event'` and `deleted_at IS NULL` at
  invite time. Re-validation at accept time may skip stale entries
  silently.
- Duplicate `(eventId, roleId)` pairs in the array are rejected at
  invite time; if they appear in stored data (e.g. through a future
  direct write not gated by the mutation), materialization deduplicates
  them on accept.

No new tables, no migrations, no index changes. The existing JSONB column
is sufficient.

## API or Handler Changes

This spec introduces **no new mutations**, **no new queries beyond the
shipped fields**, and **no migrations**. The relevant SDL (already shipped)
is:

```graphql
input InviteWorkspaceMemberEventGrantInput {
  eventId: ID!
  roleId: ID!
}

input InviteWorkspaceMemberInput {
  email: String!
  roleId: ID!
  eventGrants: [InviteWorkspaceMemberEventGrantInput!]
}

type WorkspaceInvitationEventGrant {
  event: Event!
  role: Role!
  grantedBy: User!
  createdAt: DateTime!
}

type WorkspaceInvitation {
  # … existing fields …
  eventAccessSummary: EventAccessSummary!
  eventGrants: [WorkspaceInvitationEventGrant!]!
}
```

`InviteWorkspaceMemberInput.eventGrants` is optional. A missing or empty
array means "no event grants attached".

### Validation in `inviteWorkspaceMember`

When `eventGrants` is supplied:

1. Reject when the workspace-role-side validation rejects (existing rules
   from 0001/0006: email format, role scope, last-owner, Owner-target).
2. For each grant element, in input order:
   - Reject duplicate `(eventId, roleId)` pairs across the input array.
   - Load the event; reject if missing, deleted, or in a different
     workspace.
   - Re-evaluate per-event permission via
     `requireEventPermission(ctx, { workspaceId, eventId, requiredKey: "event.members.manage" })`.
     This unions the caller's workspace role permissions with their event
     memberships for that event; deny if missing.
   - Load the role; reject if missing or deleted; reject if
     `role.scope !== 'event'`; reject if `role.workspaceId` is set and
     does not match `event.workspaceId`.
3. On success, write the validated grants to `workspace_invitations.event_grants`
   together with the invitation row. The `grantedBy` field stores the inviter
   user id; `grantedAt` stores the invite timestamp as ISO 8601.

### Materialization in `acceptWorkspaceInvitation`

Inside the existing accept transaction, after `workspace_memberships` is
created and `workspace.member_joined` is recorded:

1. Iterate the invitation's `event_grants` in stored order.
2. Dedupe on `(eventId, roleId)` (defense against future direct writes).
3. For each grant, re-load the event and the role using the transaction's
   repositories.
4. Skip silently when:
   - the event is missing or `deleted_at IS NOT NULL`, or
   - the event's `status = 'archived'`, or
   - the event's workspace differs from the invitation's workspace, or
   - the role is missing or `deleted_at IS NOT NULL`, or
   - the role's scope is not `event`, or
   - the role's `workspaceId` is set and does not match the event's
     workspace.
5. Create the `event_memberships` row inside the transaction:
   `{ workspaceId, eventId, workspaceMembershipId, roleId, createdBy: grant.grantedBy }`.
6. On a unique-violation against
   `(workspace_membership_id, event_id, role_id)`, swallow the error: the
   membership already exists (idempotent). Do not record a second
   `event.membership_granted` row for the pre-existing membership.
7. Record `event.membership_granted` only for each row that was newly
   created in step 5, inside the same transaction (see Activity Log).
   Wrap the activity write in the same try/catch only for the unique
   violation; any other error rolls back the whole accept transaction.

### `WorkspaceInvitation.eventGrants` resolver

The field resolver maps each stored entry through DataLoaders:

- `eventByIdLoader` for `event`.
- `roleByIdLoader` for `role`.
- `userByIdLoader` for `grantedBy`.
- `createdAt` returns the parsed `grantedAt` ISO timestamp.

Stale entries (referencing a deleted event, an archived event, or a
soft-deleted role) **still resolve to the underlying record** — the
GraphQL types stay non-null (`event: Event!`, `role: Role!`). The
DataLoaders intentionally include soft-deleted and archived rows; the
data model preserves history. The dashboard reads `event.deletedAt`,
`event.status`, and `role.deletedAt` to classify a grant as stale and
renders the "Will not apply" badge (see UI Notes).

This is **Path B** in the design space. **No SDL change is required**.
If a referenced record was hard-deleted (which the product flow does
not allow but is theoretically possible for system-owned data), the
loader returns `null` and the resolver omits the entry from the array
— the dashboard treats absence the same as deletion.

### `WorkspaceInvitation.eventAccessSummary`

`allEvents` is true when the invitation's `roleId` resolves to a
workspace role whose `permissions` include any **operational event
permission** key (same rule as `WorkspaceMember.eventAccessSummary`).
The operational event permission list is the single source of truth for
both the backend resolver and the dashboard's all-events-collapse
predicate (see §Permissions). Both sides import the same list to avoid
drift.

`specificEventCount` is the count of unique non-stale `(eventId,
roleId)` entries in `event_grants` (an event with multiple roles counts
once per distinct role).

## Permissions

Backend authorization is mandatory. Frontend permission checks are
convenience only. Permission checks fail closed.

Action → permission keys:

| Action | Permission key | Scope | Extra protections |
|---|---|---|---|
| Invite a member with event grants | `workspace.members.invite` plus `event.members.manage` per granted event | workspace + per-event | Owner-target if workspace role is Owner system role; revoke-and-resend if pending invitation exists for `(workspace_id, email)`; each grant must satisfy the event/role validation above |
| Read `WorkspaceInvitation.eventGrants` | `workspace.members.view` | workspace | the parent `WorkspaceInvitation` is already authorized through the members list / invitation drawer query |
| Read `WorkspaceInvitation.eventAccessSummary` | `workspace.members.view` | workspace | same |
| Accept invitation (materialize grants) | authenticated; invitation's bound email matches caller | global | grants that fail re-validation are silently skipped; no client permission override |

Frontend permission-aware UI:

- The invite dialog hides the "Event access" section entirely for callers
  whose effective permission set on every event would not allow at least
  one grant. (A caller who has `event.members.manage` on at least one event
  in the workspace sees the section.)
- The per-event picker filters to events for which the caller holds
  `event.members.manage`. The pre-resolved event filter is built from a
  workspace-scoped query that already powers the members surface's
  `Event Access` filter.
- The role select lists event-scope roles, including the system event roles
  and any non-deleted custom event roles in the workspace.

Operational event permissions list:

The "operational event permission" set used by both
`eventAccessSummary.allEvents` (backend) and the dashboard
all-events-collapse predicate (frontend) is documented in
[docs/domains/users-roles-and-permissions.md](../domains/users-roles-and-permissions.md).
A single exported list (preferably under `@runsheet/validation` or a
shared constants module imported by both backend and frontend) is the
authoritative source. If a shared module is not feasible at
implementation time, a parity test must compare the dashboard's list
against the documented backend keys.

Privilege escalation considerations:

- The invitation cannot grant a role the caller does not have permission to
  grant: per-event permission is rechecked for each grant.
- The accept-time materialization runs with no caller-supplied permission;
  it uses the validated grants as the authority. Storage of validated
  grants is the privilege check. The inviter's permissions are not
  re-checked at accept time.

## Activity Log

Per [docs/domains/activity.md](../domains/activity.md) and
[0001-core-foundation.md §Activity Log](0001-core-foundation.md):

- `workspace.member_invited` — target: `workspace_invitation`. Metadata
  extends to:

  ```json
  {
    "email": "<invitee email>",
    "role_id": "<workspace role id>",
    "expires_at": "<iso>",
    "event_grants": [
      { "event_id": "<event id>", "role_id": "<event role id>" }
    ]
  }
  ```

  `event_grants` is omitted when the invitation carries no grants. Never
  include the raw token, the token hash, or any other sensitive value.

- `workspace.invitation_revoked` — unchanged. Metadata
  `{ reason: 'manual' | 'superseded_by_resend' }`.
- `workspace.member_joined` — unchanged. Metadata `{ invitation_id, role_id }`.
- `event.membership_granted` — recorded once per successfully materialized
  grant at accept time. Metadata
  `{ workspace_membership_id, role_id, event_id }`. This matches the
  shape already produced by `grantEventMembership` (0001 / 0006).

Metadata constraints (per [activity.md §Security Rules](../domains/activity.md)
and [CONVENTIONS.md §Activity Conventions](../ai/CONVENTIONS.md)):

- Never include raw tokens, token hashes, passwords, secrets, raw URLs,
  storage keys, cookies, or authorization headers.
- Activity creation runs inside the same transaction as the state change.
- Grants that are silently skipped at materialization produce no activity
  rows, by design.

## File Handling, If Relevant

Not applicable. Invitations do not handle files.

## Token/Code Handling, If Relevant

Invitation token rules are owned by
[0001-core-foundation.md §Token/Code Handling for Invitations](0001-core-foundation.md)
and reused unchanged. Event grants do not introduce token material.

## Validation Rules

Reuse 0001's validation plus the new per-grant rules below. The dashboard
mirrors the rules client-side via `@runsheet/validation`; the backend
remains authoritative.

### Invite

In addition to the existing email + workspace-role-id rules:

- `eventGrants` is optional; missing/empty array is allowed.
- Each grant element:
  - `eventId` required, valid UUID.
  - `roleId` required, valid UUID.
  - Reject duplicates per `(eventId, roleId)` across the input array.
  - Event must exist, not be deleted, not be archived
    (`events.status != 'archived'`), and belong to the invitation's
    workspace.
  - Caller must have `event.members.manage` for the event (per-event
    re-check; backend is authoritative). The workspace-scoped
    `event.members.manage` permission on the caller's workspace role
    short-circuits the per-event check via
    `requireEventPermission`'s union behavior.
  - Role must exist, not be deleted, have `scope = 'event'`, and either
    be a system event role (`workspace_id IS NULL`) or a custom event
    role whose `workspace_id` matches the event's workspace.

Failure modes (mapped to `members.eventAccess.errors.*` in the
dashboard via the shared
[`invite-error-map.ts`](../../apps/dashboard/src/modules/workspaces/invitations/lib/invite-error-map.ts)):

- `INVALID_INPUT` "Duplicate event grant" → row-level error on the
  duplicate row; form-level toast as a fallback.
- `NOT_FOUND` "Event not found" → row-level error on the affected grant.
- `INVALID_INPUT` "Event belongs to a different workspace" → row-level error.
- `INVALID_INPUT` "Event is archived" → row-level error on the affected
  grant.
- Forbidden per-event (`event.members.manage`) → row-level error
  ("You don't have permission to grant access to this event").
- `INVALID_INPUT` "Role is not available" / "Role scope is not event" /
  "Role belongs to a different workspace" → row-level error on the
  affected grant.

### Resend (revoke-and-resend)

- The new invitation carries whatever `eventGrants` the inviter supplies
  in the resend call; old grants are discarded with the revoked row.
- The dashboard pre-populates the resend dialog with the previous grants
  (if it still has them in cache) so the inviter does not lose work; the
  user can edit before submitting.

### Accept

- Existing accept-time rules (expired/revoked/already-accepted/email
  mismatch) reject the entire operation before any membership or grants
  are materialized.
- After the workspace membership is created, each grant is re-validated
  against the transaction's repositories — **structural and state
  invariants only** (event exists, not deleted, not archived, in the
  invitation's workspace; role exists, not deleted, scope `event`,
  workspace matches). The inviter's current permissions are **not**
  re-checked at accept time; the invite-time validated grants are the
  authority.
- Stale grants are skipped silently (no error). Acceptance succeeds and
  the workspace membership row commits with whatever grants materialize.
- A duplicate `(workspace_membership_id, event_id, role_id)` unique
  violation is treated as idempotent success; no second
  `event.membership_granted` activity row is written for the
  pre-existing membership.
- Any other error inside the accept transaction (e.g. DB connection
  failure during `event_memberships.create` or
  `recordEventMembershipGranted`) rolls back the whole accept
  transaction.

## State Transitions

This spec uses the existing state transitions for invitations and event
memberships:

- Invitation: `(created) → pending → accepted | revoked | expired`. Event
  grants travel with the invitation row.
- Event membership: `(none) → granted` via either `grantEventMembership`
  or accept-time materialization. `granted → revoked` via
  `revokeEventMembership`. No update mutation in MVP.

This spec does not introduce new states or transitions.

## UI Notes

### Routes

- `/:workspaceSlug/members` — invite dialog gains the Event access
  section.
- `/:workspaceSlug/members/invitations/:invitationId` — invitation
  detail drawer renders the attached grants under the Event access
  card as inline-editable rows with the documented stale-grant
  treatment (see §Pending invitation detail drawer below).

### Invite member dialog

- Existing fields (Email, Workspace role) remain.
- Below the Workspace role select, render a collapsible **Event access**
  section. Hidden when the caller cannot grant on any event.
- Section header: "Event access" + helper copy:
  "Give this member access to specific events. They can be added to more
  events later."
- "+ Grant event access" affordance opens an inline row with two
  pickers:
  - Event combobox (filters to events the caller can manage and that are
    not deleted; excludes events already added in this draft).
  - Role select (event-scope roles only: system event roles + non-deleted
    custom event roles for this workspace).
- Each added row shows the event name + date summary + role pill. The
  row has a remove (X) button. The user can add multiple rows.
- If the workspace role is Owner or any role whose permissions include
  workspace-wide operational event permissions, render a non-removable
  "All events" pill in place of the picker, with copy:
  "This role grants access to every event in the workspace. Per-event
  grants are not needed." No `eventGrants` is sent in that case.
- Submit calls `inviteWorkspaceMember(workspaceId, input)` with the
  collected grants. Errors:
  - Row-level errors render under the offending row with the message
    from the error map.
  - Form-level errors render as destructive toasts.
- The dialog title and confirm button copy stay unchanged.

### Pending invitation detail drawer

- Render the existing invitation-summary card.
- The drawer is the **canonical edit surface** for pending invitation
  event grants. There is no separate Resend dialog in MVP.
- An **Event access** card mirrors the active-member drawer:
  - When `eventAccessSummary.allEvents === true`, render the read-only
    "All events" card with copy:
    "On accept this member will have access to every event through their
    workspace role."
  - Otherwise list the attached grants as editable rows: event name +
    date summary + role select + remove (X) button.
  - A "+ Grant event access" affordance appends a new row using the
    same event combobox / role select pickers as the active-member
    drawer's editor.
  - Each inline change (add row, remove row, change role) submits a
    **full replacement** of grants via `inviteWorkspaceMember`. The
    backend revokes the prior invitation row with
    `reason = 'superseded_by_resend'` and creates a new invitation with
    the replacement grants — the existing
    [revoke-and-resend](0006-workspace-members-and-invitations.md)
    behavior.
  - Valid grants render with a "Will receive on accept" affordance.
  - Stale grants (referencing a deleted or archived event, or a
    soft-deleted role) render disabled/muted with a "Will not apply"
    badge and an accessible tooltip explaining why. Disabled rows
    expose only a remove (X) button.
- The drawer reads `event.deletedAt`, `event.status`, and
  `role.deletedAt` to classify a row as stale (see "Stale grants
  resolve to the underlying records" in §Decisions Applied).
- Revoke invitation removes the row entirely.
- On a failed mutation, the drawer keeps the previous grants in view
  (it does not blank the editor) and surfaces the mapped error.

### Active member drawer

No UI changes specific to this spec. The active-member Event Access editor
continues to add/revoke/role-change event memberships via the existing
mutations. The materialized grants from invitation acceptance appear in
the editor the same way any other event membership does.

### Loading, empty, error

- Loading: render skeleton rows for the Event access section.
- Empty: the Event access section in the invite dialog is collapsed by
  default and shows no rows until the user adds one. The invitation
  drawer renders nothing for the Event access card when grants is empty
  AND `eventAccessSummary.allEvents` is false.
- Error: row-level errors per the validation table. The invite mutation
  never partially commits — if any grant fails server-side validation,
  the whole invite fails.

### Mobile

- The Event access section in the invite dialog collapses to a stacked
  layout. Comboboxes use the bottom-sheet variant from `@runsheet/ui`.
- The invitation drawer's Event access card uses the same stacked layout
  as the active-member drawer.

### Accessibility

- The Event access section is wrapped in a `<section>` with
  `aria-labelledby` pointing at the section heading.
- Each row has an accessible label combining event name + role.
- The "Will not apply" badge has `aria-describedby` linking to its
  tooltip text.

### i18n

All new copy lives under the existing `members.eventAccess.*`
namespace. Reuse the already-shipped keys
(`members.eventAccess.title`, `members.eventAccess.grant`,
`members.eventAccess.revoke`, `members.eventAccess.none`,
`members.eventAccess.workspaceRoleAllEvents`,
`members.eventAccess.eventLabel`, `members.eventAccess.roleLabel`,
`members.eventAccess.eventPlaceholder`,
`members.eventAccess.granted`, `members.eventAccess.roleChanged`,
etc.) without duplication.

New sub-keys to add:

- `members.eventAccess.invite.helper` — helper text under the section
  header in the invite dialog.
- `members.eventAccess.invite.add` — label for the "+ Grant event
  access" affordance in the invite dialog.
- `members.eventAccess.invite.allEvents.title` — read-only "All events"
  pill title in the invite dialog.
- `members.eventAccess.invite.allEvents.helper` — helper text for the
  "All events" pill in the invite dialog.
- `members.eventAccess.invitation.willReceiveOnAccept` — badge on each
  valid grant row in the pending-invitation drawer.
- `members.eventAccess.invitation.willNotApply` — badge on each stale
  grant row in the pending-invitation drawer.
- `members.eventAccess.invitation.willNotApply.helper` — tooltip text
  describing why a stale grant will not apply (separate keys for
  deleted event, archived event, deleted role).
- `members.eventAccess.errors.duplicate` — duplicate
  `(eventId, roleId)` pair.
- `members.eventAccess.errors.eventNotFound` — event missing or deleted.
- `members.eventAccess.errors.eventWrongWorkspace` — event in another
  workspace.
- `members.eventAccess.errors.eventArchived` — event archived.
- `members.eventAccess.errors.permissionDenied` — caller lacks
  `event.members.manage`.
- `members.eventAccess.errors.roleInvalid` — role missing, deleted,
  wrong scope, or wrong workspace.

The shared error-map helper at
`apps/dashboard/src/modules/workspaces/invitations/lib/invite-error-map.ts`
extends to cover these keys; do not fork into a parallel mapper.

## Test Plan

### Backend integration (`apps/api/src/modules/workspaces/invitations/`)

- Invite with no `eventGrants` records `workspace.member_invited` without
  `event_grants` in metadata; the row's `event_grants` column equals
  `'[]'::jsonb`.
- Invite with one valid `(eventId, roleId)` pair stores the grant and
  records `workspace.member_invited` with the corresponding `event_grants`
  metadata entry (`{ event_id, role_id }`, no other fields, input order
  preserved).
- Invite with a duplicate `(eventId, roleId)` pair across the input array
  rejects with `INVALID_INPUT`.
- Invite with an event from a different workspace rejects.
- Invite with a deleted event rejects.
- Invite with an **archived event** rejects with `INVALID_INPUT`
  "Event is archived".
- Invite when the caller lacks `event.members.manage` on one of the
  granted events rejects (workspace-scoped `event.members.manage` on the
  caller's workspace role short-circuits the per-event check).
- Invite by a caller in workspace A naming an event in workspace B
  rejects (cross-workspace defense).
- Invite with a workspace-scope `roleId` in `eventGrants` rejects.
- Invite with a deleted role in `eventGrants` rejects.
- Invite with a custom event role whose `workspace_id` differs from the
  event's workspace rejects.
- Accept materializes one `event_memberships` row per valid grant inside
  the same transaction; `event.membership_granted` is recorded per
  newly-created row; duplicate `(workspace_membership_id, event_id,
  role_id)` is silently treated as success and **no second
  `event.membership_granted` row** is written for the pre-existing
  membership.
- Accept skips a grant whose event was deleted between invite and accept;
  no `event_memberships` row and no activity row are written for that
  grant.
- Accept skips a grant whose event became **archived** between invite
  and accept.
- Accept skips a grant whose role was soft-deleted between invite and
  accept.
- Accept skips a grant whose event was re-parented to a different
  workspace between invite and accept (cannot happen via product flows,
  but the materialization helper defends against it).
- Accept-time materialization does not consult the inviter's current
  permissions — a grant whose inviter has since lost
  `event.members.manage` still materializes if structural invariants
  hold.
- Acceptance rolls back end-to-end if a non-unique error is thrown
  inside the accept transaction (e.g. a forced
  `recordEventMembershipGranted` failure rolls back the workspace
  membership).
- Resending (revoke-and-resend) discards the prior `event_grants` with
  the revoked row and stores the new grants on the new invitation.
- `WorkspaceInvitation.eventGrants` resolver loads `event`, `role`, and
  `grantedBy` through DataLoaders without N+1 — assertion uses a query
  counter to confirm exactly one batched load per loader across a
  payload of N grants.
- The resolver returns the underlying records for stale grants (event
  deleted/archived or role soft-deleted) — the GraphQL types stay
  non-null. The dashboard classifies staleness from the returned
  `deletedAt` / `status` fields.
- `WorkspaceInvitation.eventAccessSummary.allEvents` is true when the
  workspace role carries any operational event permission; otherwise it
  is false and `specificEventCount` equals the count of unique valid
  `(eventId, roleId)` entries (an event referenced by multiple roles
  counts once per distinct role).
- Workspace isolation: invitations and grants do not leak across
  workspaces (queries by workspace A return no grants belonging to
  workspace B).

### Backend unit / helper

- `validateInvitationEventGrants` rejects duplicates, missing events,
  wrong-workspace events, missing roles, workspace-scope roles, and
  cross-workspace custom event roles.
- `materializeInvitationEventGrants` skips stale entries silently and
  swallows the unique-violation case.

### Dashboard unit

- Invite dialog state machine: adding, removing, and submitting grant
  rows produces the expected `eventGrants` payload.
- Permission visibility: the Event access section hides when the caller
  has no `event.members.manage` on any event.
- Workspace-role-with-workspace-wide-event-permissions branch: the
  picker collapses to the read-only "All events" pill and submits no
  `eventGrants`.
- Error mapper: each backend error code maps to a specific
  `members.invite.errors.*` key.

### Manual preview checklist

- Invite a Viewer with two event grants; accept as the invitee; both
  event memberships materialize on accept.
- Invite an Admin with no `eventGrants`; the dialog shows the "All
  events" pill; no event memberships are created at accept beyond what
  the workspace role implies.
- Delete one of the granted events between invite and accept; accept
  succeeds, the workspace membership is created, and only the still-valid
  grant materializes; activity log shows one `event.membership_granted`.
- Archive one of the granted events between invite and accept; accept
  succeeds and skips that grant; no `event.membership_granted` row for
  the archived event.
- Soft-delete one of the granted event roles between invite and accept;
  accept succeeds and skips that grant.
- From the pending invitation drawer, add an event grant inline; the
  invitation is replaced via revoke-and-resend; the new grants appear
  on the refreshed drawer.
- From the pending invitation drawer, remove an event grant inline; the
  remaining grants persist on the new invitation.
- Open the drawer when one of the existing grants targets a now-deleted
  event; the row renders disabled with a "Will not apply" badge and the
  tooltip explains why.

## Acceptance Criteria

1. `workspace_invitations.event_grants` is documented as a canonical
   foundation column and `0001-core-foundation.md` includes a pointer to
   this spec for its semantics.
2. `0006-workspace-members-and-invitations.md` no longer describes
   invitations as carrying only a workspace role; it points to this spec
   for the extended behavior.
3. `inviteWorkspaceMember` validates every grant per the rules in
   §Validation Rules — including duplicate rejection, archived-event
   rejection, per-event `event.members.manage`, role scope/workspace
   checks — and stores validated grants verbatim.
4. `acceptWorkspaceInvitation` materializes valid grants atomically with
   the workspace membership, skipping stale entries silently (deleted
   event, archived event, re-parented event, deleted role, wrong-scope
   role, wrong-workspace role), and tolerating duplicate event-membership
   uniqueness violations without writing a second
   `event.membership_granted` activity row for the pre-existing
   membership.
5. `workspace.member_invited` activity metadata carries an `event_grants`
   array entry when the invitation has grants, with shape
   `{ event_id, role_id }` per element and no other fields;
   `event.membership_granted` is recorded once per **newly-created**
   event membership at accept time.
6. The Invite member dialog exposes an Event access section gated by
   `event.members.manage` on at least one event; per-event grant rows
   support add and remove; validation errors map to documented
   `members.eventAccess.errors.*` keys via the existing
   `invite-error-map` helper (no parallel mapper).
7. Workspace-role-carrying-workspace-wide-event-permissions collapses
   the Event access section to a read-only "All events" pill that sends
   no `eventGrants`. The dashboard predicate uses the same operational
   event permission list the backend uses for
   `eventAccessSummary.allEvents`.
8. The pending invitation detail drawer remains the canonical edit
   surface: each inline add/remove/role-change submits a full
   replacement via `inviteWorkspaceMember` (revoke-and-resend). Valid
   grants render with a "Will receive on accept" affordance; stale
   grants render disabled with a "Will not apply" badge and tooltip.
   The drawer keeps the previous grants on screen if the mutation
   fails.
9. Resending an invitation (whether via the drawer's inline edit or any
   future entry point) replaces grants with the resender's freshly
   validated payload; the previous grants are discarded with the
   revoked row.
10. Workspace isolation is enforced server-side: invitations and grants
    from another workspace are never returned, accepted, or
    materialized.
11. Activity metadata for invitations and grants never contains tokens,
    token hashes, raw URLs, storage keys, passwords, or secrets.
12. New copy is localized under `members.eventAccess.*` in
    `@runsheet/i18n`.

## Required Amendments to Existing Specs

The following must land alongside or immediately after this spec to
remove the documentation drift:

- **0001-core-foundation.md**
  - §Data Model Changes / `workspace_invitations`: add a row documenting
    the `event_grants` JSONB column and link this spec.
  - §Validation Rules / `inviteWorkspaceMember`: add a sentence pointing
    to this spec for the optional `eventGrants` validation rules.
  - §State Transitions / Workspace invitation: add a sentence noting that
    invitation acceptance also materializes attached event grants per
    this spec.
  - §Activity Log: amend the `workspace.member_invited` metadata note to
    reference the `event_grants` extension.
- **0006-workspace-members-and-invitations.md**
  - Replace "An invitation only assigns a workspace role. Event
    memberships are granted separately when event-specific access is
    needed." with a sentence pointing to this spec.
  - Update the Invite dialog UI section to mention the Event access
    section.
  - Update the pending invitation drawer section: the drawer is the
    canonical edit surface for pending event grants (inline
    add/remove/role-change via revoke-and-resend); cross-reference
    0008 for the "Will receive on accept" / "Will not apply" badges
    and the stale-grant rendering rules.

These amendments are scoped, not full rewrites, and are listed as task
01 in the companion task directory.

## Open Questions

- **Should the invite mutation expose a per-row error code instead of a
  single rejection?** Today the mutation is all-or-nothing. If the
  product needs partial-success semantics, that is a future change.
- **Should portal contacts ever receive an event grant via invitation?**
  Per [docs/domains/workspaces.md §Portal Boundary](../domains/workspaces.md),
  no. This spec inherits the existing rule.
- **Should we expose a per-grant "Will not apply" reason to the inviter
  in copy?** The drawer shows the stale state with a tooltip; whether
  the tooltip text differentiates "event deleted" vs "event archived"
  vs "role deleted" is a small copy-only follow-up.

Resolved decisions (formerly open):

- **Should resend pre-fill the previous grants?** Resolved: no separate
  Resend dialog or pre-fill flow in MVP. The pending invitation drawer
  is the canonical edit surface and edits inline via revoke-and-resend
  through `inviteWorkspaceMember`. A future "separate Resend dialog"
  with cache pre-fill is out of scope.

## Rollout/Migration Notes

- **No migrations.** The `event_grants` JSONB column and check constraint
  already exist (added in commit `d5bad02`).
- **Backwards compatibility.** Existing invitation rows default to
  `'[]'::jsonb`. The accept path treats empty as a no-op.
- **Activity log backwards compatibility.** `workspace.member_invited`
  rows written before this spec have no `event_grants` key in metadata;
  consumers must treat the key as optional.
- **i18n keys.** Add the new `members.eventAccess.invite.*`,
  `members.eventAccess.invitation.*`, and
  `members.eventAccess.errors.*` keys to
  `packages/i18n/src/locales/en/` under the existing
  `members.eventAccess.*` namespace.
- **No feature flag required.**

Before event dashboards? **Yes.** Event dashboards will rely on a single,
documented invitation flow that already produces event memberships at
accept time. Until the spec/implementation drift is resolved, downstream
specs cannot reference invitation behavior with confidence.
