# Workspace Members and Invitations

## Status

shipped

## Audit notes (2026-05-21)

- Final status: `shipped`.
- Evidence: GraphQL read fields
  (`WorkspaceMember.eventAccessSummary`, `eventMemberships`,
  `activity`) in `apps/api/schema/workspace.schema.graphql` with
  resolvers at `apps/api/src/modules/workspaces/members/fields.ts`;
  members tests at
  `…/members/{access,activity,last-owner,owner-target,resolvers.integration,ownership-flows.integration,member-read-fields.integration}.test.ts`;
  dashboard members surface under
  [apps/dashboard/src/modules/workspaces/members/](../../apps/dashboard/src/modules/workspaces/members)
  (list table + toolbar, detail drawer, details/activity tabs,
  remove-member dialog, leave dialog, role-change plan helpers with
  tests); path-based drawer route at
  `apps/dashboard/src/routes/_app/$workspaceSlug/members/...`;
  invitation flow components and helpers under
  `apps/dashboard/src/modules/workspaces/invitations/`.
- Remaining gaps: none material. Pending-invitation activity tab is
  intentionally MVP-omitted.

## Context

Spec [0001-core-foundation.md](0001-core-foundation.md) introduced the full backend membership model: `workspace_memberships` (statuses `active` and `removed`), `workspace_invitations` (hashed-token, 14-day expiry, email-bound), `event_memberships` (per-event with required `event_id`), the mutations `inviteWorkspaceMember`, `revokeWorkspaceInvitation`, `acceptWorkspaceInvitation`, `updateWorkspaceMemberRole`, `removeWorkspaceMember`, `grantEventMembership`, `revokeEventMembership`, last-owner protection, Owner-target protection, and self-removal blocking. Spec [0002-dashboard-shell-and-workspace-navigation.md](0002-dashboard-shell-and-workspace-navigation.md) introduced the authenticated dashboard shell, the workspace boundary at `/:workspaceSlug`, the invitation acceptance route at `/_auth/invite/:token`, and a `/:workspaceSlug/members` placeholder route. Spec [0004-files-and-media.md](0004-files-and-media.md) introduced the user avatar file model (`users.avatar_file_id`, `User.avatar`).

This spec completes the workspace member management product surface backed by those foundations. It covers the members list page, the per-member detail drawer (Details and Activity tabs), the invite flow, the resend and revoke invitation actions, the workspace-role change action, the per-event grant and revoke flow surfaced from within the member detail drawer, and the remove-member action. It does not introduce new mutations, new permissions, or new activity types.

Affected personas: Owner and Admin (full mutation access); Event Creator, Guestlist Manager, Check-in Staff, and Viewer (read access; mutation controls hidden). External partner contacts must not reach this surface — portal access is order-scoped only ([workspaces.md §Portal Boundary](../domains/workspaces.md)).

The design reference is [docs/designs/members/](../designs/members/). Several elements visible in the design are out of MVP and are intentionally not specified here (see [Non-Goals / Out of Scope](#non-goals--out-of-scope)).

### Workspace admin surface — route map

The workspace admin product surface is split across three approved specs. Each spec owns one route group:

| Route | Owner spec | Purpose |
|---|---|---|
| `/:workspaceSlug/settings` | [0005-workspace-settings.md](0005-workspace-settings.md) | Workspace identity (name, slug, logo), Time & region placeholder, Danger zone placeholder |
| `/:workspaceSlug/members`, `/:workspaceSlug/members/:workspaceMembershipId` (+ nested `/activity`), `/:workspaceSlug/members/invitations/:invitationId` (+ nested `/activity`) | this spec (0006) | Member list, member detail drawer, invitations, event-membership grant/revoke |
| `/:workspaceSlug/settings/roles`, `/:workspaceSlug/settings/roles/new`, `/:workspaceSlug/settings/roles/:roleId` (+ nested `/permissions`, `/assigned-users`), `/:workspaceSlug/settings/roles/:roleId/duplicate` | [0007-workspace-roles-and-permissions.md](0007-workspace-roles-and-permissions.md) | System and custom roles, permission editor, assigned users |

Members live at the workspace top level under `/:workspaceSlug/members`, not under `/settings`, matching the design breadcrumb `Workspace > Members`. The `/:workspaceSlug/settings` layout owned by 0005 hosts the roles surface introduced by 0007.

## Goals

- Render a members list page at `/:workspaceSlug/members` that unifies active members from `workspace_memberships` and pending invitations from `workspace_invitations`.
- Provide filters (search, role, status, event access) and a stable list ordering.
- Render a member detail drawer driven by a path-based child route (`/:workspaceSlug/members/:workspaceMembershipId` for active members; `/:workspaceSlug/members/invitations/:invitationId` for pending invitations), with Details and Activity tabs.
- Let a member with `workspace.members.invite` invite a workspace user by email and selected workspace-scope role; let them resend (revoke-and-resend) and revoke pending invitations.
- Let a member with `workspace.members.update` change another member's workspace role (subject to last-owner and Owner-target protection).
- Let a member with `workspace.members.remove` remove another member (subject to last-owner, Owner-target, and self-removal protection).
- Let a member with `event.members.manage` grant and revoke per-event event memberships from inside the member detail drawer.
- Render a per-member Activity tab that lists activity for the member's account and activity that targeted the member.
- Provide locale strings under a new `members.*` namespace in `@runsheet/i18n`.

## Non-Goals / Out of Scope

The following appear in the members design but are out of scope for this MVP slice.

- **"Disabled" member status.** [0001-core-foundation.md §Non-Goals](0001-core-foundation.md) explicitly excludes a `DISABLED` status, `disabled_at`, and `disable`/`enable` mutations. MVP membership statuses are `active` and `removed` only ([workspaces.md §Workspace Membership Status](../domains/workspaces.md)). The Status filter and Status column do not expose `Disabled`.
- **"Last active" timestamp.** [0001-core-foundation.md §Non-Goals](0001-core-foundation.md) excludes `users.last_login_at`. The members list omits the "Last active" column; the member detail drawer omits the "Last active" meta line. See [Open Questions](#open-questions).
- ~~**Self-removal / "leave workspace".**~~ Resolved by
  [0014-member-self-leave-and-ownership-transfer.md](0014-member-self-leave-and-ownership-transfer.md).
  The Remove member control remains disabled server-side for self
  targets (`removeWorkspaceMember` still rejects self). On the
  dashboard, the self row's Danger Zone now renders a "Leave
  workspace" affordance in place of the disabled Remove control.
- **Member restore after removal.** [workspaces.md §Removed](../domains/workspaces.md): removed is final in MVP; a removed user can be re-invited and accepts a new membership row.
- **Multiple workspace roles per membership.** [0001-core-foundation.md §Non-Goals](0001-core-foundation.md).
- ~~**Dedicated ownership-transfer mutation.**~~ Resolved by
  [0014-member-self-leave-and-ownership-transfer.md](0014-member-self-leave-and-ownership-transfer.md),
  which introduces the explicit `transferWorkspaceOwnership` mutation
  and the matching UI affordance. The legacy
  `updateWorkspaceMemberRole(targetMembershipId, ownerRoleId)` path
  still works for backwards compatibility, but the dashboard now
  routes Owner transfer through the dedicated mutation.
- **Bulk invite / CSV import.**
- **Allowed-email-domain filtering on invites.** [workspaces.md §Workspace Invitation](../domains/workspaces.md): future, not MVP.
- **"Copy invite link" UI in production.** Raw invitation tokens are never exposed to ordinary clients in production ([0001-core-foundation.md §Token/Code Handling for Invitations](0001-core-foundation.md)). The dev-only `inviteLink` payload field gated by `EXPOSE_INVITATION_LINK_IN_PAYLOAD` is not surfaced in production UI.
- **Updating an event membership in place.** [0001-core-foundation.md §API or Handler Changes](0001-core-foundation.md): no `updateEventMembership` mutation in MVP. Per-event role changes are implemented as `revokeEventMembership` + `grantEventMembership`.
- **All-events event memberships.** [workspaces.md §Event Membership](../domains/workspaces.md): there are no all-events event memberships. Workspace-wide event capability comes from the workspace role.
- **Guestlist-scoped event memberships.** Future.
- **Multi-workspace switcher, workspace settings, roles & permissions detail editing.** Owned by [0002-dashboard-shell-and-workspace-navigation.md](0002-dashboard-shell-and-workspace-navigation.md), [0005-workspace-settings.md](0005-workspace-settings.md), and [0007-workspace-roles-and-permissions.md](0007-workspace-roles-and-permissions.md).

## Product Docs Consulted

- [docs/README.md](../README.md)
- [docs/product/vision.md](../product/vision.md)
- [docs/product/mvp.md](../product/mvp.md) §Workspaces, §Roles, Permissions, and Event Memberships
- [docs/product/glossary.md](../product/glossary.md) — workspace member, workspace role, event membership, event member, system event role, custom event role, portal access
- [docs/product/core-flows.md](../product/core-flows.md) §Flow 1: Workspace Setup, §Flow 2: Event Setup, §Cross-Flow Rules

## Domain Docs Consulted

- [docs/domains/workspaces.md](../domains/workspaces.md) §Workspace Member, §Workspace Role, §Event Membership, §Workspace Invitation, §Workspace Membership Status, §Inviting Members, §Changing Workspace Roles, §Removing Members, §Granting an Event Membership, §Revoking an Event Membership, §Security Rules, §Activity History
- [docs/domains/users-roles-and-permissions.md](../domains/users-roles-and-permissions.md) §Workspace Membership, §Workspace Role, §Event Membership, §Invitation, §Invariants, §Authorization Rules, §Activity Log
- [docs/domains/events.md](../domains/events.md) §Event Member, §Managing Event Memberships
- [docs/domains/activity.md](../domains/activity.md) §Workspace Activity, §Event Activity, §Security Rules
- [docs/domains/files.md](../domains/files.md) — referenced indirectly via 0004 for user avatars
- [docs/ai/CONVENTIONS.md](../ai/CONVENTIONS.md) §Token and Code Conventions, §Activity Conventions, §Permission Naming
- [docs/dev/operating-manual.md](../dev/operating-manual.md) §4, §5, §9

## Decisions Applied

- **Reuse 0001's data model, mutations, and protections.** This spec does not redefine the workspace member, event membership, or invitation model. Every backend action listed here uses a mutation already specified in [0001-core-foundation.md](0001-core-foundation.md).
- **Members route at workspace top level.** Per the design breadcrumb `Workspace > Members` and the existing 0002 placeholder, members lives at `/:workspaceSlug/members`, not under `/settings/*`. Workspace settings (0005) and Roles & permissions (0007) are separate top-level surfaces.
- **Drawer pattern: child-route overlay.** Both this spec and [0007-workspace-roles-and-permissions.md](0007-workspace-roles-and-permissions.md) use TanStack Router child routes that overlay the parent list page as a side drawer. The list page is the layout route; the detail (drawer) is a nested child route at `/:workspaceSlug/members/:workspaceMembershipId` (or `/:workspaceSlug/settings/roles/:roleId`). The list stays mounted while the child route renders the drawer, preserving scroll, filters, and sort. Tabs inside the drawer are themselves nested child routes (e.g. `/members/:workspaceMembershipId/activity`, `/settings/roles/:roleId/permissions`) so each tab is deep-linkable and the back button steps through tab navigation naturally. Active members and pending invitations use **separate path namespaces** (`/members/:workspaceMembershipId` vs. `/members/invitations/:invitationId`) — there is no compound identifier to parse and no colon-prefix routing convention.
- **Members list is a unified view over two sources.** Active members come from `workspace_memberships` where `status = 'active'`; pending members come from `workspace_invitations` where `accepted_at IS NULL AND revoked_at IS NULL AND expires_at > now()`. The Status column shows `Active` or `Pending invite`; removed memberships, accepted invitations, revoked invitations, and expired invitations are excluded from the default list (see [State Transitions](#state-transitions) and [Validation Rules](#validation-rules)).
- **Resend invitation is revoke-and-resend.** Per [0001-core-foundation.md §Decisions Applied](0001-core-foundation.md), `inviteWorkspaceMember` revokes any existing active invitation for `(workspace_id, email)` with reason `superseded_by_resend` and creates a new invitation. No dedicated `resendInvitation` mutation is added.
- **Invitations may carry pending event grants.** Beyond the workspace role, an invitation may attach one or more per-event grants that materialize as `event_memberships` when the invitee accepts. The invite mutation, accept-time materialization, validation rules, dashboard UI, and stale-grant behavior are owned by [0008-workspace-invitation-event-grants.md](0008-workspace-invitation-event-grants.md).
- **Per-event role change is revoke-and-grant.** Per [0001-core-foundation.md §API or Handler Changes](0001-core-foundation.md), there is no `updateEventMembership`. Changing a member's role on an event issues `revokeEventMembership` for the existing membership then `grantEventMembership` for the new role. The dashboard does this client-side as two sequential mutations.
- **Last-owner protection wording is canonical.** All copy referring to the Owner constraint uses the canonical sentence "A workspace must always have at least one active Owner." UI copy can paraphrase ("At least one owner is required.") but rejection messages from the backend use the canonical sentence.
- **Owner-target protection.** Member-management mutations targeting an Owner-system-role member require an Owner caller ([0001-core-foundation.md §Decisions Applied](0001-core-foundation.md)).
- **Self-removal is blocked at both layers.** The Remove member control is disabled when the target is the caller; the backend independently rejects `removeWorkspaceMember` with self target.
- **Production UI never exposes raw invitation tokens.** "Resend" issues a fresh invite. "Copy invite link" is not in the UI in production builds.
- **Activity types use canonical strings.** Per [activity.md §Workspace Activity](../domains/activity.md) and [0001-core-foundation.md §Activity Log](0001-core-foundation.md). Metadata field-change deltas use `{ field: { from, to } }` directly at top level.
- **Member detail Activity feed is scoped per [Validation Rules](#validation-rules).** It includes rows where the member is either actor or primary target, scoped to the active workspace, filtered by per-record activity-view permissions.
- **All copy lives in `@runsheet/i18n` under a new `members.*` namespace.**

## Data Model Changes

None. This spec does not add tables, columns, indexes, or constraints. All required state is already on `workspace_memberships`, `workspace_invitations`, `event_memberships`, `roles`, and `activity_log` per 0001.

## API or Handler Changes

This spec introduces **no new mutations**, **no new database tables**, and **no new migrations**. The only API surface added is **read-only SDL fields** listed under [New GraphQL read fields](#new-graphql-read-fields) below.

The dashboard consumes existing mutations from [0001-core-foundation.md §API or Handler Changes](0001-core-foundation.md):

- `inviteWorkspaceMember(workspaceId, input)` — also used for "resend".
- `revokeWorkspaceInvitation(invitationId)`.
- `acceptWorkspaceInvitation(token)` — used by 0002's `/_auth/invite/:token` route; out of scope for the members surface itself.
- `updateWorkspaceMemberRole(memberId, roleId)`.
- `removeWorkspaceMember(memberId)`.
- `grantEventMembership(input)` — required `eventId`.
- `revokeEventMembership(eventMembershipId)`.

### New GraphQL read fields

This spec keeps the two existing root queries from [0001-core-foundation.md](0001-core-foundation.md) — `workspaceMembers(workspaceId, status)` and `workspaceInvitations(workspaceId, includeAccepted, includeRevoked)` — and merges them client-side into the unified list view. No new unified-connection root field or union type is introduced. This keeps the API surface aligned with 0001's existing shape and avoids parallel API designs.

The following are net-new SDL read fields. All are **read-only**: no new mutations, no new tables, no new columns, no migrations:

- `WorkspaceMember.eventAccessSummary: EventAccessSummary!` — derived. Fields:
  - `allEvents: Boolean!` — true when the member's workspace role's `permissions` array contains any operational event permission key (`event.view`, `event.update`, `event.archive`, `event.restore`, `event.delete`, `event.settings.manage`, `event.members.manage`, `event.activity.view`).
  - `specificEventCount: Int!` — count of `event_memberships` rows for this workspace membership across all events in the workspace.
- `WorkspaceMember.eventMemberships: [EventMembership!]!` — used by the member detail drawer to render the per-event grant list. Backed by reads against the existing `event_memberships` table for this workspace membership. The field is a per-member convenience.
- `WorkspaceMember.activity(after: String, first: Int): ActivityConnection!` — paginated activity feed scoped to this member. See [Validation Rules](#validation-rules) for the inclusion rule.

These fields are read-only and require a `WorkspaceMember` already authorized through `workspace.members.view`. A DataLoader batches `eventAccessSummary` and `eventMemberships` lookups per [operating-manual.md §4 and §5](../dev/operating-manual.md). Repository batch helpers must back the loaders (e.g. `eventMembershipsRepo.listByWorkspaceMembershipIds(ids)`).

For the members list, the dashboard runs `workspaceMembers(workspaceId, status: [ACTIVE])` and `workspaceInvitations(workspaceId, includeAccepted: false, includeRevoked: false)` concurrently and merges results into a single virtual list before applying client-side filters and sorting. Pagination is implementation-side; for MVP the dashboard fetches up to a sensible cap (recommended 200 of each) and surfaces a TODO for cursor-based pagination if real workspaces exceed that cap. The spec does not introduce a server-side unified connection.

### Dashboard GraphQL documents (handwritten gql.tada)

Under `apps/dashboard/src/graphql/` per [operating-manual.md §9](../dev/operating-manual.md):

- `fragments/member-row.ts`, `fragments/member-detail.ts`, `fragments/invitation-row.ts`, `fragments/event-membership-row.ts`.
- `queries/workspace-members.ts`, `queries/workspace-member.ts` (detail), `queries/workspace-invitations.ts` (if separate from `workspace-members`), `queries/workspace-member-activity.ts`.
- `mutations/invite-workspace-member.ts`, `mutations/revoke-workspace-invitation.ts`, `mutations/update-workspace-member-role.ts`, `mutations/remove-workspace-member.ts`, `mutations/grant-event-membership.ts`, `mutations/revoke-event-membership.ts`.

Hooks live under `apps/dashboard/src/modules/workspaces/members/api/` and `apps/dashboard/src/modules/workspaces/invitations/api/`. Components import hooks only.

## Permissions

Backend authorization is mandatory. Frontend permission checks are convenience only. Workspace isolation is enforced server-side: every read and mutation derives `workspaceId` from a verified membership context. The slug is a routing convenience only. Permission checks fail closed.

### Action → permission keys

All keys exist in [0001-core-foundation.md §Permission catalog](0001-core-foundation.md). For event-scoped actions, the backend follows the event-scoped authorization sequence: workspace check + event ownership check + union of workspace role permissions and event-membership role permissions for the target event.

| Action | Permission key | Scope | Extra protections |
|---|---|---|---|
| View members list | `workspace.members.view` | workspace | — |
| View pending invitations | `workspace.members.view` | workspace | — |
| View member detail | `workspace.members.view` | workspace | — |
| View member activity tab | `workspace.members.view` plus per-record activity permissions (see [Activity Log](#activity-log)) | workspace | — |
| Invite member | `workspace.members.invite` | workspace | Owner-target if invitation role is the Owner system workspace role; revoke-and-resend when an active invitation already exists for `(workspace_id, email)` |
| Revoke pending invitation | `workspace.members.invite` | workspace | — |
| Update workspace role | `workspace.members.update` | workspace | last-owner protection; Owner-target protection; self target is blocked when the change would leave the workspace without an active Owner |
| Remove member | `workspace.members.remove` | workspace | last-owner protection; Owner-target protection; self target is blocked unconditionally; cascade-removes the member's event memberships |
| Grant event membership | `event.members.manage` | event (workspace ∪ event memberships) | event must belong to the same workspace and not be deleted; target workspace membership must be active; role must have `scope = 'event'` and `deleted_at IS NULL`; reject duplicate `(workspace_membership_id, event_id, role_id)` |
| Revoke event membership | `event.members.manage` | event | — |

### Last-owner protection

A workspace must always have at least one membership where `role_id` equals the Owner system workspace role's id AND `status = 'active'` ([0001-core-foundation.md §Permission Rules](0001-core-foundation.md)). The backend rejects:

- `removeWorkspaceMember` that would leave zero active Owner memberships.
- `updateWorkspaceMemberRole` where the target's current role is the Owner system workspace role and the new role is not, and the target is the only active Owner.

Counting only considers the Owner *system* workspace role (key `owner`), not custom roles that happen to carry equivalent permissions.

### Owner-target protection

When a member-management mutation targets a member whose current role OR new role is the Owner system workspace role, the caller's role must also be the Owner system workspace role:

- `updateWorkspaceMemberRole` and `removeWorkspaceMember` enforce this for the target's current role.
- `updateWorkspaceMemberRole` additionally enforces this for the new role (cannot promote to Owner unless caller is Owner).
- `inviteWorkspaceMember` enforces this when the invitation's `role_id` is the Owner system workspace role.

### Self-lockout prevention

- `removeWorkspaceMember` rejects when the target membership id resolves to the caller's own membership ([0001-core-foundation.md §Validation Rules](0001-core-foundation.md): "Reject if caller targets themselves").
- `updateWorkspaceMemberRole` rejects when the caller targets self AND the change would violate last-owner protection (e.g. demoting self while last Owner).
- `updateWorkspaceMemberRole` is otherwise allowed on self, but the UI disables the control on the caller's own row to prevent accidental capability loss; the backend remains authoritative.

### Invitation security

- Raw invitation tokens MUST NOT appear in any GraphQL response in production. `workspaceInvitations` and `Workspace.members(...)` never return `token_hash` or raw tokens ([0001-core-foundation.md §Token/Code Handling for Invitations](0001-core-foundation.md)).
- The dev-only `inviteLink` field gated by `EXPOSE_INVITATION_LINK_IN_PAYLOAD` (off in production) is not exposed by the UI.
- "Resend" calls `inviteWorkspaceMember`; the previous invitation is revoked with reason `superseded_by_resend` and a fresh 14-day expiry is issued.
- Accepting an invitation requires the same email the invitation was bound to (case-normalized lowercase).
- Expired (`expires_at <= now()`), revoked, or already-accepted invitations are rejected at accept time.
- Accepting an invitation also re-checks the target workspace inside
  the accept transaction. If the workspace is deactivated per
  [0015-workspace-deactivation-and-deletion.md](0015-workspace-deactivation-and-deletion.md),
  `acceptWorkspaceInvitation` rejects with the existing invitation-
  cannot-be-accepted error shape, marks the invitation revoked, and
  records the revocation reason `workspace_deactivated`.

### Frontend permission-aware UI (convenience only)

- Hide "Invite member" without `workspace.members.invite`.
- Hide row actions for pending invitations (Resend, Revoke) without `workspace.members.invite`.
- Disable the workspace-role select inside the member detail drawer without `workspace.members.update`; also disable on the caller's own row.
- Hide "Remove member" without `workspace.members.remove`; disable on the caller's own row; disable when the target is the last Owner.
- Hide per-event role selects and the "+ Grant access" affordance without `event.members.manage` for the relevant event.
- Hide the workspace-role select entries that resolve to the Owner system workspace role when the caller is not Owner.

## Activity Log

Per [activity.md §Workspace Activity](../domains/activity.md) and [0001-core-foundation.md §Activity Log](0001-core-foundation.md):

- `workspace.member_invited` — target: `workspace_invitation`. Metadata: `{ email, role_id, expires_at }`. The `email` field is the only PII permitted in this metadata payload and stores only the invitee's email address — no display name, IP address, user agent, or other personal data. Never include raw token, token hash, or any other sensitive value.
- `workspace.invitation_revoked` — target: `workspace_invitation`. Metadata: `{ reason: 'manual' | 'superseded_by_resend' | 'workspace_deactivated' }`.
- `workspace.member_joined` — target: `workspace_member`. Metadata: `{ invitation_id, role_id }`. Recorded by `acceptWorkspaceInvitation` (out of scope for this surface; documented here for completeness).
- `workspace.member_role_changed` — target: `workspace_member`. Metadata: `{ "role_id": { "from": <previous>, "to": <new> } }` using the canonical `{ field: { from, to } }` shape.
- `workspace.member_removed` — target: `workspace_member`. Metadata: `{}` (no extra fields required).
- `event.membership_granted` — target: `event_membership`. Metadata: `{ workspace_membership_id, role_id, event_id }`.
- `event.membership_revoked` — target: `event_membership`. Metadata: `{}` (no extra fields required).

Metadata constraints ([activity.md §Security Rules](../domains/activity.md), [CONVENTIONS.md §Activity Conventions](../ai/CONVENTIONS.md)):

- Never include raw tokens, token hashes, passwords, secrets, raw URLs, storage keys, cookies, or authorization headers.
- Field-change deltas use `{ field: { from, to } }` directly at top level.
- Activity creation runs in the same transaction as the state change ([operating-manual.md §4](../dev/operating-manual.md)).

### Member detail Activity tab — inclusion rule

The Activity tab on the member detail drawer is a derived feed. A row is included if all of the following are true:

- `activity_log.workspace_id` equals the active workspace.
- The viewer holds the per-scope activity-view permission for the row's domain (e.g. `event.activity.view` via workspace role or event membership for event-scoped rows; `activity.view` via workspace role for workspace-scoped rows; per-domain `*.activity.view` keys per [activity.md §Suggested Activity Permissions](../domains/activity.md)).
- At least one of the following holds:
  - `actor_type = 'user' AND actor_user_id = <member.user.id>` (the member performed the action).
  - `target_type = 'workspace_member' AND target_id = <member.id>` (the action targeted the membership).
  - `target_type = 'workspace_invitation' AND metadata.email = <member.user.email>` (invitation events that pertain to this user).

The implementation may extend the rule for richer feeds (e.g. attendee-targeting activity that lists the member as approver), but the spec only mandates the rule above. Activity is read-only; no mutation writes to this tab.

## File Handling, If Relevant

User avatars are referenced via `User.avatar` (added by [0004-files-and-media.md](0004-files-and-media.md)). The members list and detail drawer render avatars from `User.avatar.url` when available, falling back to initials when null. This spec does not change file handling; uploads happen on the user profile surface owned by future work (out of scope).

This spec never stores file URLs, MIME types, or storage keys on member or invitation records ([CONVENTIONS.md §File Conventions](../ai/CONVENTIONS.md)).

## Token/Code Handling, If Relevant

Invitation token rules are owned by [0001-core-foundation.md §Token/Code Handling for Invitations](0001-core-foundation.md) and are reused unchanged:

- Raw token is an exact 24-character base64url value generated server-side from 18 random bytes. Stored value is `base64url(HMAC_SHA256(TOKEN_SECRET, raw)).slice(0, 24)` in `workspace_invitations.token_hash` (`varchar(24)`).
- Production: backend composes the invitation email with the raw token. The raw token is never returned in any GraphQL response that ordinary clients can read. The members surface never exposes the raw token.
- 14-day expiry strictly enforced server-side.
- Re-invite revokes the existing active invitation (reason `superseded_by_resend`) and creates a new row with a fresh raw token and hash.
- `workspaceInvitations` and `Workspace.members` queries never return `token_hash` or any raw token.
- Activity metadata never contains raw tokens or `token_hash`.

## Validation Rules

Reuse 0001's validation. The dashboard mirrors the rules client-side via `@runsheet/validation`; the backend remains authoritative.

### Invite member

- `email`: required, valid email format, normalized lowercase ([0001-core-foundation.md §Validation Rules](0001-core-foundation.md)). Reject if a non-removed membership already exists for `(workspace_id, email)`. Replace (revoke-and-resend) when an active invitation already exists.
- `roleId`: required. Must reference a role with `scope = 'workspace'` and `deleted_at IS NULL`; if `is_system = false`, `workspace_id` must match.
- Inviting into the Owner system workspace role requires the caller to be Owner.

### Update workspace role

- `roleId`: must reference a role with `scope = 'workspace'` and `deleted_at IS NULL`; if `is_system = false`, `workspace_id` must match. Roles with `scope = 'event'` are rejected with error code `role_invalid_scope`. Deleted roles are rejected with `role_deleted`.
- Reject when demotion would leave zero active Owner memberships (last-owner protection) with error code `last_owner_protected`.
- Reject when current role or new role is the Owner system workspace role and the caller is not Owner, with error code `owner_target_protected`.
- The backend allows self-target role change in general (the caller may demote themselves to a different non-Owner role, accepting the resulting capability loss on the next request). Two cases reject:
  - Self-target combined with last-owner protection (caller is the only active Owner and the new role is not Owner) — error code `last_owner_protected`.
  - Self-target with Owner-target rules when the new role would require Owner caller — error code `owner_target_protected`.
- The UI additionally disables the workspace-role select on the caller's own row to prevent accidental capability loss; the backend remains authoritative and accepts the mutation under the rules above.
- Error code mapping for the UI: `role_invalid_scope` and `role_deleted` render as field errors on the role select; `last_owner_protected` and `owner_target_protected` render as destructive toasts with the canonical wording; `permission_denied` renders as a destructive toast.

### Remove member

- Target must be `active`. Already-removed targets are idempotent: the backend returns the current `WorkspaceMember` row (with `status = 'removed'`) without writing a second `workspace.member_removed` activity row. The UI surfaces this as success and removes the row from the list. No second activity entry is written.
- Reject when self target.
- Reject when last Owner.
- Reject when target current role is Owner and caller is not Owner.
- Cascade-removes the member's event memberships in the same transaction ([workspaces.md §Removed](../domains/workspaces.md), [0001-core-foundation.md §State Transitions](0001-core-foundation.md)).

### Grant event membership

- `workspaceMembershipId`: must reference a workspace membership with `status = 'active'` in the same workspace as the event.
- `roleId`: must reference a role with `scope = 'event'` and `deleted_at IS NULL`; if `is_system = false`, `workspace_id` must match.
- `eventId`: required. Event must belong to the same workspace and `deleted_at IS NULL`.
- Reject duplicate `(workspace_membership_id, event_id, role_id)` per the unique constraint.

### Revoke event membership

- Target must exist. The backend is idempotent: if the event membership row is already gone, the mutation returns the target id without writing a second `event.membership_revoked` activity row. The UI surfaces this as success.

### Pending invitation row in the list

- Included when `accepted_at IS NULL AND revoked_at IS NULL AND expires_at > now()`.
- A pending invitation with an expired `expires_at` is excluded from the default list. The UI may add an "Include expired" toggle in a future spec; out of scope here.

### Status filter

- Allowed values: `Active`, `Pending invite`. `Disabled` is not exposed.
- `Removed`, `Accepted`, `Revoked`, `Expired` are not exposed in the filter or default list.

### Member detail Activity tab pagination

- Cursor-based connection (`first`, `after`) returning rows newest-first. Page size: implementation default; recommended 25. `pageInfo.hasNextPage` exposed.

### Member detail Event Access editor

- Changing the role on an existing per-event row issues `revokeEventMembership(currentMembershipId)` then `grantEventMembership({ workspaceMembershipId, eventId, roleId: newRoleId })`. If the revoke succeeds and the grant fails, the UI displays the failure and prompts the user to retry (which only retries the grant). If the revoke fails, no grant fires.
- Removing an event row issues `revokeEventMembership` only.
- Adding a new event row issues `grantEventMembership` only.
- The dashboard wraps the revoke+grant pair in user-visible optimistic UI but does not assume server-side atomicity. Per [0001-core-foundation.md §API or Handler Changes](0001-core-foundation.md), there is no `updateEventMembership`.
- Partial-failure handling: if the revoke succeeds and the subsequent grant fails, the row is left without an event membership (a strictly more restrictive state than before). The UI renders an inline `AlertMessage` on the affected row with copy keyed under `members.errors.eventRoleChangePartialFailure` (recommended copy: "We removed the previous role but couldn't apply the new one. Retry to restore access.") and a "Retry" button that re-issues only the grant. The audit trail will show `event.membership_revoked` and (on retry success) `event.membership_granted`; this is expected behavior and consumers of activity feeds should not be surprised by the pair.

## State Transitions

This spec exercises existing state transitions from [0001-core-foundation.md §State Transitions](0001-core-foundation.md):

- **Workspace membership**: `(none) → active` via `acceptWorkspaceInvitation` (out of scope for this surface, but the resulting `active` membership appears in the list). `active → removed` via `removeWorkspaceMember`. Final.
- **Workspace invitation**: `(created) → expires_at = invited_at + 14 days`. `→ accepted_at, accepted_by` on accept. `→ revoked_at` on revoke (`manual`) or re-invite (`superseded_by_resend`). Expired = `expires_at <= now()` and not accepted.
- **Event membership**: created via `grantEventMembership`, removed via `revokeEventMembership`. No update transition in MVP.

This spec does not introduce new states or transitions.

## UI Notes

### Route

- `/:workspaceSlug/members` — members list page. Replaces the placeholder at `apps/dashboard/src/routes/_app/$workspaceSlug/members.tsx` from [0002-dashboard-shell-and-workspace-navigation.md](0002-dashboard-shell-and-workspace-navigation.md). Requires `workspace.members.view`.
- `/:workspaceSlug/members/:workspaceMembershipId` — opens the member detail drawer for an active member. The index render is the Details tab. Deep-linkable. Closing the drawer routes back to `/:workspaceSlug/members` and preserves filters.
- `/:workspaceSlug/members/:workspaceMembershipId/activity` — opens the drawer directly on the Activity tab. Tab segments are kebab-case child routes: the index render is the default tab (Details), and explicit child segments are `activity` for active members and `activity` for pending invitations. [0007-workspace-roles-and-permissions.md](0007-workspace-roles-and-permissions.md) uses the same kebab-case casing for tab child segments (`permissions`, `assigned-users`).
- `/:workspaceSlug/members/invitations/:invitationId` — opens the pending invitation detail drawer. The drawer is the canonical edit surface for pending event grants per [0008-workspace-invitation-event-grants.md](0008-workspace-invitation-event-grants.md); the invitation-summary card is followed by an Event access card whose inline add/remove/role-change submits revoke-and-resend through `inviteWorkspaceMember`. The index render is the invitation summary; `/:workspaceSlug/members/invitations/:invitationId/activity` opens the invitation-scoped Activity tab.
- Invitation acceptance lives at `/_auth/invite/:token` and is owned by [0001-core-foundation.md](0001-core-foundation.md) and [0002-dashboard-shell-and-workspace-navigation.md](0002-dashboard-shell-and-workspace-navigation.md).

### Design References

- [docs/designs/design-system.md](../designs/design-system.md)
- [docs/designs/members/members-list.png](../designs/members/members-list.png) — members list page
- [docs/designs/members/members-detail.png](../designs/members/members-detail.png) — member detail drawer, Details tab
- [docs/designs/members/members-detail.owner.png](../designs/members/members-detail.owner.png) — Owner member detail (last-owner protection state)
- [docs/designs/members/members-detail.assign.png](../designs/members/members-detail.assign.png) — grant event access inline expander
- [docs/designs/members/members-detail.activity.png](../designs/members/members-detail.activity.png) — Activity tab

Design elements that diverge from this spec (do not implement as drawn): the "Disabled" status pill in `members-list.png`, the "Last active" column and meta line. The "Transfer ownership before removing this member" verb is implemented in [0014-member-self-leave-and-ownership-transfer.md](0014-member-self-leave-and-ownership-transfer.md) as a dedicated `transferWorkspaceOwnership` mutation and affordance.

### Members list page

- Page chrome: workspace shell from [0002-dashboard-shell-and-workspace-navigation.md](0002-dashboard-shell-and-workspace-navigation.md). Breadcrumb: `{workspace name} > Workspace > Members`.
- Header: title `members.list.title` ("Members"), subtitle `members.list.subtitle` ("Manage who can access this workspace, what they can do in it, and which specific events they can reach."). Right side: "Invite member" primary button (hidden without `workspace.members.invite`). Member count badge right-aligned, muted (`members.list.totalCount`).
- Filter row:
  - Search input `members.list.filters.search.placeholder` ("Search by name or email…"), `/` keyboard hint.
  - Role dropdown — All / individual workspace roles.
  - Status dropdown — All / Active / Pending invite. Does not include Disabled.
  - Event access dropdown — All / All events / Specific events / No event access.
- Table columns:
  - **Member** — `EntityAvatar` (initials fallback) + name + secondary email. The current user's row shows a "You" pill.
  - **Workspace Role** — colored dot + role name + small tertiary "via {role} role" copy.
  - **Event Access** — small color-swatch group + label "All events" / "{n} specific events" / "No event access". For pending invitations, render the eventual role's event access prediction or a muted "—".
  - **Status** — colored dot + label "Active" or "Pending invite". The Status filter excludes Disabled per [Non-Goals](#non-goals--out-of-scope).
- Row click navigates to the appropriate detail child route. Active member rows navigate to `/:workspaceSlug/members/:workspaceMembershipId`; pending invitation rows navigate to `/:workspaceSlug/members/invitations/:invitationId`. The backend derives the workspace from the verified membership context and verifies that the referenced workspace membership or invitation belongs to the active workspace. The path id is never trusted for authorization — it is treated as an opaque identifier in a parsed URL segment.
- Default sort: active members alphabetical by name, pending invitations grouped at the bottom in invite-time descending order. This default is required for parity across implementations.

### Member detail drawer

- Header: avatar + name + "(You)" suffix on the current user + Active status badge + kebab menu + close.
- Meta row: "Joined {date}" only. "Last active" is omitted in this spec (see [Non-Goals](#non-goals--out-of-scope)). For pending invitations, render "Invited {date}" and "Expires {date}".
- Tabs (pill variant): **Details** · **Activity** ({count}).

#### Details tab

- **Workspace role** card:
  - Role name (bold) + role description (muted, sourced from `roles.description`) on the left.
  - Role select on the right.
  - The select lists workspace-scope roles (system + non-deleted custom) the caller is permitted to assign. Owner role entries are hidden when the caller is not Owner.
  - Disabled when the viewer is the same user as the target (helper tooltip `members.detail.role.cannotChangeSelf`).
  - Disabled when the viewer lacks `workspace.members.update`.
- **Event access** card:
  - Header text varies:
    - If the member's workspace role grants workspace-wide event permissions (`eventAccessSummary.allEvents` is true), copy: "This member can access every event through their workspace role." with a read-only "All events" card. No per-event editor.
    - Otherwise: copy: "This member only sees events listed here." with the editable per-event list and a "+ Grant access" affordance on the right (hidden without `event.members.manage` on at least one event in the workspace).
  - Per-event row: event swatch/icon + event name + date range + per-event role select. Removing an event row issues `revokeEventMembership`. Changing the role issues `revokeEventMembership` + `grantEventMembership` (see [Validation Rules](#validation-rules)).
  - Inline expander row: event combobox + role select + Cancel / Add access buttons. Submit calls `grantEventMembership`.
  - The combobox excludes events for which an event membership with the same role already exists. (Different roles on the same event are allowed per the uniqueness rule on `(workspace_membership_id, event_id, role_id)`.)
- Footer:
  - Remove member (destructive outline).
  - Disabled when the viewer targets themself, when the member is the last active Owner, when the viewer lacks `workspace.members.remove`, or when Owner-target protection would block the call. Helper copy "At least one owner is required. Transfer ownership before removing this member." renders in the last-Owner case (paraphrased from the canonical sentence).

For pending invitation rows opened from the list, the Details tab swaps the role card for an invitation-summary card (invited email, invited role, who invited, expiry) plus row actions: **Resend invitation** (revoke-and-resend), **Revoke invitation**. The drawer also renders an **Event access** card per [0008-workspace-invitation-event-grants.md](0008-workspace-invitation-event-grants.md): valid pending grants render with a "Will receive on accept" affordance, stale grants (deleted event, archived event, or soft-deleted role) render disabled with a "Will not apply" badge, and inline add/remove/role-change submits a full replacement via `inviteWorkspaceMember` (the existing revoke-and-resend path). Activity tab content for an invitation row shows the `workspace.member_invited` and `workspace.invitation_revoked` rows tied to that invitation.

#### Activity tab

- Search input + Event filter + Type filter (filters use the existing activity types from [activity.md §Activity Type Catalog](../domains/activity.md)).
- Timeline grouped by Today / Yesterday / Earlier headers (locale-aware).
- Each row: icon + bold action + secondary context + monospaced timestamp. Bottom "Load more" button drives cursor pagination.
- Empty state copy: "No activity yet." (`members.detail.activity.empty`).

### Invite member dialog

- Triggered by the page header "Invite member" button.
- Modal `Dialog` (not a drawer).
- Fields: Email input (validated client-side); Workspace role select (filtered to workspace-scope roles, Owner option hidden unless caller is Owner).
- An optional **Event access** section follows the workspace role select; per-event grant rows attach event memberships that materialize on accept. The section is gated, validated, and shaped per [0008-workspace-invitation-event-grants.md](0008-workspace-invitation-event-grants.md).
- Submit → `inviteWorkspaceMember`. Successful response toasts a success message; if the response payload includes a pending invitation (it always does), the row appears in the list immediately.
- Errors (mapped to localized copy in `members.errors.*`):
  - `email_invalid` → field error.
  - `email_already_member` → field error.
  - `email_has_pending_invitation` → not an error; the mutation succeeds via revoke-and-resend. The dialog confirms "Sent a new invitation to {email}".
  - `role_invalid_scope` → form error.
  - `role_deleted` → form error.
  - `permission_denied` → destructive toast.
  - generic → destructive toast.

### Confirmations and destructive dialogs

- **Remove member confirm**: title "Remove {name}?". Body: "Workspace and event-specific access will be revoked. Historical activity remains visible." Confirm button "Remove member" (destructive). Disabled when last-owner protection blocks.
- **Revoke invitation confirm**: title "Revoke invitation to {email}?". Body: "They will no longer be able to join with the existing link." Confirm button "Revoke invitation" (destructive).
- **Resend invitation confirm**: not required; resend silently revokes-and-resends with a success toast that explains what happened.

### Loading, empty, error, no-results

- **Loading**: table skeleton rows, drawer skeleton sections.
- **Empty (no members)**: not realistic — the creator is always a member. The page does not render an empty state for zero members.
- **No search results**: `Empty` block with "No members match these filters." plus a "Reset filters" action.
- **Error**: page-level `AlertMessage` with retry; mutation errors via destructive toast. Permission denials map to a localized "You don't have permission to do that." toast.

### Mobile

- Filter row collapses behind a "Filters" sheet trigger; selected filter values render as inline chips on the page.
- Table collapses to the DataTable mobile-list layout introduced by the recent shared DataTable changes (each row becomes a stacked card with member, workspace role, event access summary, status).
- The drawer becomes a full-height bottom sheet.
- The invite dialog becomes a bottom sheet on narrow widths.

### Keyboard and focus

- The members list supports `/` to focus search.
- Tab order follows visual order; row activation uses Enter.
- Drawer and dialog primitives from `@runsheet/ui` provide focus trap and Escape-to-close.
- Cmd/Ctrl+Enter submits the active form inside the drawer/dialog.

### Accessibility

- Avatars: container uses `aria-label="{name}"`; initials are `aria-hidden="true"`.
- Status badges, role pills, and event-access summary text labels are always present (color is supplementary).
- Per-event role select has an accessible label including the event name, e.g. `Role for {event name}`.
- The Remove member control announces both the action and the protection state via `aria-describedby` when disabled.
- Toasts use `role="status"` for non-destructive and `role="alert"` for destructive outcomes.
- Activity rows include an accessible name combining action + actor + timestamp; the timestamp uses `<time datetime="...">`.

### i18n

- New namespace: `members.*` (e.g. `members.list.title`, `members.detail.role.cannotChangeSelf`, `members.detail.eventAccess.allEvents`, `members.invite.dialog.email.label`, `members.errors.emailAlreadyMember`).
- Shared namespaces: `common.*` (Save, Discard, Cancel, Remove), `errors.*` (generic toasts).

## Test Plan

Backend coverage is already specified in [0001-core-foundation.md §Test Plan](0001-core-foundation.md), including invite/accept/revoke/role-change/remove/last-owner/Owner-target/self-removal/event-membership scenarios. This spec adds:

### Backend integration

- The members list view runs `workspaceMembers` (status `ACTIVE`) and `workspaceInvitations` (open) concurrently, scoped by `workspace.members.view`, and renders the merged result as one virtual list.
- `WorkspaceMember.eventAccessSummary` returns `allEvents = true` for Owner and Admin (workspace-wide event permissions); returns `allEvents = false` and a correct `specificEventCount` for other roles.
- `WorkspaceMember.eventMemberships` returns only memberships for the target workspace membership; isolation verified across workspaces.
- `WorkspaceMember.activity` returns the union described in [Activity Log §Inclusion rule](#activity-log) and respects per-record activity permissions.
- Activity rows for the entire surface contain the canonical metadata shapes and never contain raw tokens, token hashes, raw URLs, storage keys, passwords, or secrets.

### Backend repository/DataLoader

- `eventMembershipsRepo.listByWorkspaceMembershipIds(ids)` batch helper returns correctly partitioned rows.
- DataLoader keyed on workspace membership id batches the per-row event access summary computation.

### Dashboard tests (minimal and critical)

Per [operating-manual.md §13](../dev/operating-manual.md) and the dashboard testing rules in [`apps/dashboard/CLAUDE.md`](../../apps/dashboard/CLAUDE.md): use Vitest `*.test.ts` for pure logic, hooks, decision helpers, and error mapping co-located beside the helper. Do not add `*.test.tsx`, React Testing Library, jsdom, route integration tests, or MSW unless the dashboard testing convention changes. Destructive-action safety, security-adjacent UI gating, and the partial-failure recovery flow are verified manually via the preview workflow against the acceptance criteria below.

#### Dashboard unit (Vitest, pure logic) — `*.test.ts`

Co-locate beside the helper.

- **Mutation error mappers** (`use-update-workspace-member-role`, `use-remove-workspace-member`, `use-invite-workspace-member`): documented error codes map to the documented localized keys; `last_owner_protected` and `owner_target_protected` resolve to keys whose copy quotes the canonical sentence "A workspace must always have at least one active Owner." verbatim.
- **Event role-change orchestration**: given a saved per-event row and a chosen new role id, the helper produces the two-step plan `revokeEventMembership(currentId)` then `grantEventMembership({ workspaceMembershipId, eventId, roleId: newRoleId })`; partial-failure recovery returns a single-step retry plan (`grantEventMembership` only).
- **Member-route discriminator**: given route params, returns `{ kind: 'active', workspaceMembershipId }`, `{ kind: 'invitation', invitationId }`, or `{ kind: 'not-found' }`. The drawer's empty-state branch depends on this.

#### Manual preview-workflow checklist (no automated dashboard component tests)

These are verified in the preview workflow against the spec acceptance criteria. Document the run in the implementation handoff.

- **Destructive safety — Remove member confirm flow**: the destructive confirm dialog opens with the spec's title / body / confirm copy resolved through the documented i18n keys; clicking Confirm fires `removeWorkspaceMember`; clicking Cancel fires nothing; clicking outside / pressing Escape behaves as Cancel.
- **Security gating — last-Owner Remove disabled**: a target whose current role is the Owner system workspace role and who is the only active Owner renders the Remove control disabled with helper copy paraphrased from the canonical sentence. The control fires no mutation when clicked.
- **Security gating — self-target Remove and self-target role select disabled**: the caller's own row disables Remove and disables the role select; no mutation fires.
- **Security gating — Owner-target protection**: a non-Owner viewer on an Owner-system-role target cannot see the Owner option in the role select.
- **Security gating — no raw invite link in production**: the invite dialog and the pending-invitation drawer never render any DOM string that matches a raw invitation link / token pattern, even when the `inviteLink` dev-only field is selected by a hand-modified document.
- **Partial-failure recovery — event role change**: with `revokeEventMembership` succeeding and `grantEventMembership` failing (induce via the dev tooling or a temporary network override), the inline alert appears with the canonical copy and a Retry button. Retry re-issues only the grant; a second failing retry leaves the alert visible.

All other rendered scenarios (filters, list rendering, drawer chrome, activity tab, mobile breakpoints, accessibility audit) are also verified manually via the preview workflow against the acceptance criteria below.

### Acceptance Criteria

1. Members list renders active members from `workspace_memberships` (where `status = 'active'`) and pending invitations from `workspace_invitations` (open and unexpired) as one unified list.
2. Status filter exposes only `Active` and `Pending invite`. No `Disabled` value appears anywhere in the UI or filter.
3. The members list omits a "Last active" column.
4. Member detail drawer is reachable via the path-based child routes (`/members/:workspaceMembershipId` for active members; `/members/invitations/:invitationId` for pending invitations); back navigation closes the drawer and preserves filters and scroll.
5. A user with `workspace.members.invite` can invite a member by email and selected workspace role; the new pending invitation row appears.
6. Re-inviting the same email replaces the prior pending invitation via revoke-and-resend; two activity rows are recorded (`workspace.invitation_revoked` with reason `superseded_by_resend`, then `workspace.member_invited`).
7. A user with `workspace.members.invite` can revoke a pending invitation; the row leaves the list and `workspace.invitation_revoked` (reason `manual`) is recorded.
8. A user with `workspace.members.update` can change a non-Owner member's workspace role; the change persists and `workspace.member_role_changed` is recorded.
9. A non-Owner cannot change an Owner-system-role member's role; Owner-target protection denies the mutation.
10. The last active Owner cannot be demoted or removed; the UI disables the controls and the backend rejects the mutation.
11. Caller cannot remove themself via `removeWorkspaceMember`: the backend rejects with `FORBIDDEN`. On the dashboard, the self row's Danger Zone renders the "Leave workspace" affordance introduced by [0014](0014-member-self-leave-and-ownership-transfer.md) in place of the disabled Remove control.
12. A user with `event.members.manage` can grant and revoke per-event event memberships; changing the role of an existing grant is implemented as revoke + grant.
13. Granting an event membership for an event in a different workspace, for a deleted event, or for a workspace-scope role is rejected; granting a duplicate `(workspace_membership_id, event_id, role_id)` is rejected.
14. Removing a member cascade-removes the member's event memberships in the same transaction.
15. Member detail Activity tab returns rows where the member is actor or primary target, scoped to the active workspace and filtered by per-record activity permissions.
16. No raw invitation tokens, token hashes, raw URLs, storage keys, passwords, or secrets appear in any GraphQL response or activity metadata.
17. No "Copy invite link" action exists in production UI.
18. New copy is localized under `members.*` in `@runsheet/i18n`.

## Open Questions

The following are deferred. None blocks task generation; each is acceptable to defer.

- **"Last active" support.** Surfacing a per-member "Last active" timestamp requires `users.last_login_at`, which is out of scope per [0001-core-foundation.md §Non-Goals](0001-core-foundation.md). Until a product decision adds it, the column and meta line are omitted.
- ~~**Ownership transfer flow.**~~ Resolved by
  [0014-member-self-leave-and-ownership-transfer.md](0014-member-self-leave-and-ownership-transfer.md):
  ownership transfer is now performed via the explicit
  `transferWorkspaceOwnership` mutation, which atomically swaps both
  roles and emits a `workspace.ownership_transferred` activity row.
- **Member activity feed scope.** This spec defines a default inclusion rule. The implementation may expand it to include attendee-targeting actions where the member is the approver. Out of scope for this spec.
- **Per-portal-contact membership.** Partner contacts cannot become members in MVP ([workspaces.md §Portal Boundary](../domains/workspaces.md)). Future.
- **Atomic `updateEventMembership` mutation.** The revoke+grant pattern can leave a member without access if the grant fails. Adding a single atomic `updateEventMembership(membershipId, newRoleId)` mutation would eliminate the partial-failure window but is out of scope for this MVP slice ([0001-core-foundation.md §API or Handler Changes](0001-core-foundation.md): "There is no `updateEventMembership` in MVP"). The UI mitigates with the explicit retry flow documented under [Validation Rules](#validation-rules).

## Rollout/Migration Notes

- **Depends on 0001 and 0002**: every mutation, validation, and protection used here is defined in 0001; the shell and workspace boundary used here are defined in 0002. No additional migrations are needed.
- **Depends on 0004 for avatars**: user avatars resolve through `User.avatar` per [0004-files-and-media.md](0004-files-and-media.md). If 0004 has not shipped when this spec is implemented, the UI falls back to initial-only avatars and ships unaffected.
- **Independent of 0005 and 0007**: this spec can ship in parallel with workspace settings and roles & permissions.
- **No migrations**: no schema changes. New GraphQL read fields are SDL-only and do not require migrations.
- **i18n keys**: add the `members.*` namespace in `packages/i18n/src/locales/en/` during implementation.
- **No feature flag** is required.

### Implementation phasing (guidance for task planning)

The task planner should sequence work so each phase is independently testable and reviewable. Recommended order:

1. **Backend read fields and DataLoaders.** Add the SDL read fields under [New GraphQL read fields](#new-graphql-read-fields) (`WorkspaceMember.eventAccessSummary`, `WorkspaceMember.eventMemberships`, `WorkspaceMember.activity`). Add repository batch helpers (`eventMembershipsRepo.listByWorkspaceMembershipIds`, count helpers as needed) and the DataLoaders that back them. Add backend integration tests for the new fields, workspace isolation, and the member-activity inclusion rule.
2. **Dashboard GraphQL documents and hooks.** Add handwritten gql.tada documents under `apps/dashboard/src/graphql/` (queries, fragments, mutation wrappers) and the corresponding hooks under `apps/dashboard/src/modules/workspaces/members/api/` and `apps/dashboard/src/modules/workspaces/invitations/api/`.
3. **Members list page.** Replace the `/:workspaceSlug/members` placeholder route. Wire the merged `workspaceMembers` + `workspaceInvitations` query path, filters (search, role, status, event access), and the unified table. Cover loading, no-results, and error states.
4. **Member detail drawer — Details tab.** Add the child-route drawer at `/members/:workspaceMembershipId` (and `/members/invitations/:invitationId`) with the Details tab content (workspace role card, event access card read-only path), header meta, and close behavior. Render the Owner read-only state with the last-owner helper copy.
5. **Invite / resend / revoke invitation flows.** Add the invite dialog, surface the resend behavior (revoke-and-resend via `inviteWorkspaceMember`), and the revoke invitation confirm dialog. Wire pending-invitation rows in the list and drawer.
6. **Workspace role change and remove member.** Wire `updateWorkspaceMemberRole` from the role select with last-owner / Owner-target / self-target rules. Wire `removeWorkspaceMember` with the destructive confirm dialog.
7. **Event access editor.** Wire the per-event role list, the "+ Grant access" inline expander, removal, and the revoke+grant role-change flow with the partial-failure recovery alert.
8. **Member detail Activity tab.** Wire the activity feed with grouped Today/Yesterday/Earlier headers, search, event filter, type filter, and cursor pagination.
9. **Tests.** Cover both backend integration scenarios listed under [Test Plan](#test-plan) and dashboard component/integration tests across the surfaces above. Verify permission-aware UI for Owner, Admin, and Viewer.

Phases 1–2 are backend- and document-only and can land in one merge. Phases 3–8 are dashboard slices and each unblocks a real user flow. Phase 9 lives alongside each preceding phase; testing should not be left until the end.
