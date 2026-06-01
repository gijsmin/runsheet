# Domain: Workspaces

## Purpose

A workspace is the top-level customer environment in Runsheet.

It is the main boundary for data ownership, access control, billing, users, roles, permissions, events, and partners.

Every internal user works inside one or more workspaces. Every event belongs to one workspace. Every partner belongs to one workspace.

## Core Concepts

## Workspace

A workspace represents the company, event agency, production team, or operational group using Runsheet.

Examples:

- Event organizer
- Festival operations team
- Production company
- Venue operator
- Artist hospitality team
- Agency managing guestlists for multiple events

## Workspace Member

A workspace member is a user who has access to the workspace.

A member has:

- User account
- Workspace membership
- Workspace role (workspace-scoped permissions)
- Zero or more event memberships (event-scoped permissions)
- Membership status

## Workspace Role

A workspace role is a named set of permissions. Roles are stored as rows in a generic `roles` table with two orthogonal fields: `scope` (`workspace` | `event`) and `is_system` (boolean).

Role categories (derived from `scope × is_system`):

- `scope = 'workspace'`, `is_system = true` — global, seeded workspace roles. Visible to every workspace. System role name, description, key, and permission set are read-only.
- `scope = 'workspace'`, `is_system = false` — per-workspace custom roles with a `workspace_id`. Visible only inside the owning workspace. Created, updated, deleted, and restored through mutations gated by `workspace.roles.*`. Role deletion sets `roles.deleted_at` and never hard-deletes the row. The permission set of a custom role is managed through a dedicated permissions mutation.
- `scope = 'event'`, `is_system = true` — global, seeded event roles used through event memberships. Visible to every workspace.
- `scope = 'event'`, `is_system = false` — per-workspace custom event roles. `workspace_id` is set. Visible inside the owning workspace. Created, updated, deleted, restored, and re-permissioned through generic role-management mutations gated by `workspace.roles.*`. Role deletion sets `deleted_at` and never hard-deletes the row.

A workspace membership references a `role_id` that resolves to a role with `scope = 'workspace'` (system or custom for the same workspace). Roles with `scope = 'event'` are not valid in `workspace_memberships.role_id` or `workspace_invitations.role_id`.

Workspace roles authorize workspace-scoped actions and may also grant workspace-wide event permissions. A permission like `event.update` held on a workspace role grants that capability on every event in the workspace. The seeded Owner and Admin workspace roles carry the full set of operational event permissions for that reason. `event.create` is workspace-scoped because no target event exists when an event is being created. Workspace roles that do not carry operational event permissions require event memberships for any event-scoped action.

Seeded system workspace roles:

- Owner
- Admin
- Event Creator
- Guestlist Manager
- Check-in Staff
- Viewer

## Permission

A permission is a specific capability granted through a role.

Workspace-scoped permissions are evaluated against the workspace role. Event-scoped permissions are evaluated against the union of the workspace role's permissions and the event membership role permissions for the target event. Workspace role event permissions therefore apply to every event in the workspace; event membership role permissions apply only to the assigned event.

Permissions are enforced by the backend.

Frontend checks may hide or show UI, but backend checks are the security boundary.

## Event Membership

An event membership connects a workspace member to an event role for exactly one event. `event_id` is required. Event memberships add event-scoped capabilities on top of the workspace role.

The referenced role must be a role with `scope = 'event'` — either a system event role (Event Manager, Guestlist Manager, Check-in Staff, Viewer) or a custom event role (`scope = 'event'`, `is_system = false`). There are no all-events event memberships — workspace-wide event permissions belong on the workspace role.

Revoking an event membership removes the row; activity captures history.

## Event Member

An event member is a workspace member with one or more event memberships for the relevant event. A workspace member whose workspace role carries workspace-wide operational event permissions (such as Owner or Admin) is effectively an event member of every event in the workspace through the workspace role alone.

## Event

An event belongs to one workspace.

The workspace owns the event and all event-scoped data, including guestlists, attendees, items, orders, event templates, briefing pages, check-in data, reports, and activity.

## Partner

A partner belongs to one workspace.

Partners are reusable across events inside the workspace.

A partner can be linked to one or more event orders.

## Workspace Slug

A workspace slug is a globally unique, URL-safe identifier for the workspace.

Rules:

- Globally unique across Runsheet.
- Lowercase, URL-safe (letters, digits, and hyphens).
- Generated from the workspace name on creation; editable later by an authorized user.
- May be used in user-facing URLs and admin views.
- Changing the slug should be possible for an authorized user but should be done carefully because it may invalidate existing URLs.

## Workspace Settings

Workspace settings control workspace-level behavior and metadata.

Examples:

- Workspace name
- Workspace logo
- Default locale
- Default timezone
- Start of week
- Billing details
- Member management settings
- Security settings
- Default role settings where supported

Event presentation settings, such as email styling, order portal styling, and briefing page styling, belong to events, not workspaces.

## Ownership and Boundaries

## Data Boundary

The workspace is the top-level data boundary.

Workspace-owned data includes:

- Workspace members
- Workspace roles
- Workspace permissions
- Events
- Partners
- Workspace settings
- Billing and subscription state
- Workspace-level activity where applicable
- Workspace-scoped files (workspace logo)

User avatar files are user-scoped, not workspace-owned. See [Files domain](files.md).

Event-owned data is still indirectly owned by the workspace through the event.

Event-owned data includes:

- Guestlists
- Attendees
- Custom fields
- Items
- Orders
- Event templates
- Briefing pages
- Check-in data
- Reports
- Event activity
- Event-scoped files (event image, template media)

## Access Boundary

A user can only access a workspace if they have an active workspace membership.

A user may belong to multiple workspaces.

Users must explicitly select or operate within a workspace context before accessing workspace data.

## Partner Boundary

Partners belong to the workspace.

Partners are not created separately per event.

An event order references a workspace partner.

This allows the same partner to be reused across multiple events.

## Event Boundary

Events belong to one workspace.

A workspace member's workspace role determines workspace-scoped capabilities and may also carry workspace-wide event permissions. The seeded Owner and Admin workspace roles carry the full operational event permission set, so members in those roles act on every event in the workspace via the workspace role alone.

Workspace roles that do not carry operational event permissions (Event Creator, Guestlist Manager, Check-in Staff, Viewer) need event memberships for event-scoped operations. The workspace `Event Creator` role authorizes creating events; the actual operational permissions inside any specific event come from event memberships granted on that event.

## Portal Boundary

External partner contacts who access an order portal are not workspace members by default.

A portal link gives access to a specific order only.

Portal access must not expose the internal workspace, workspace members, unrelated events, unrelated partners, or unrelated orders.

Portal contacts cannot receive event memberships unless they are also invited and become workspace members.

## Lifecycle

## Workspace Creation

A workspace is created when a user starts using Runsheet for a new operational group.

The creator should become the workspace Owner.

Required initial data and bootstrap:

- Workspace record (name, slug)
- A workspace membership for the creator with the Owner system workspace role

No event membership is created at bootstrap. The Owner workspace role already carries workspace-wide operational event permissions, so the creator can operate on every event in the workspace through their workspace role alone.

## Workspace Invitation

Workspace members can be invited by users with the required permission.

Invitation flow:

1. Existing member invites a user by email.
2. Invited user receives an invitation.
3. Invited user accepts the invitation.
4. User becomes a workspace member with the assigned workspace role.

An invitation only assigns a workspace role. Event memberships are granted separately when event-specific access is needed. An Admin invited later inherits workspace-wide operational event permissions through the Admin workspace role; a member assigned the Event Creator, Guestlist Manager, Check-in Staff, or Viewer workspace role needs event memberships for event-scoped operations.

Workspace invitations expire 14 days after they are sent. Expired invitations cannot be accepted; the inviter must send a new invitation.

Allowed email domains are not part of MVP.

## Workspace Membership Status

Workspace membership statuses in MVP:

- Active
- Removed

A pending invitation is not a membership status in MVP. Pending invitations live in `workspace_invitations` until accepted; the membership row is created with `status = "active"` at accept time.

## Active

The user can access the workspace according to their workspace role and any event memberships they hold.

## Removed

The user no longer has access to the workspace. Removal cascade-removes the member's event memberships.

Removed is final in MVP. Removed members are not restorable. A removed membership does not block a future invitation; if the user is invited again and accepts, a new membership row is created.

Historical activity should still reference the original actor where possible.

## Workspace Update

Workspace metadata can be updated by users with the required permission.

Examples:

- Rename workspace
- Update logo
- Update default timezone / locale / start of week
- Update billing details
- Update security settings

## Workspace Deactivation

Workspace deactivation is a reversible Owner-only closure flow defined
by
[docs/specs/0015-workspace-deactivation-and-deletion.md](../specs/0015-workspace-deactivation-and-deletion.md).
The workspace row remains indefinitely and no workspace-owned data is
removed. The lifecycle is captured by two nullable columns:
`workspaces.deactivated_at` and `workspaces.deactivated_by`.

When `deactivated_at` is non-null, normal workspace-scoped reads and
mutations reject through the central backend guard. Restore is
available indefinitely to an authenticated active Owner membership via
the explicit restore path. Event statuses, memberships, files, partner
contacts, and sessions are not mutated by deactivation.

Workspace hard delete, scheduled deletion, file purge, anonymization,
backup retention, and DSR automation are not part of the deactivation
MVP. Billing coordination is implemented by
[0020 Billing & Subscription MVP](../specs/0020-billing-and-subscription-mvp.md):
deactivation enqueues a cancel-at-period-end Stripe action through
`billing_action_outbox`; restore does not auto-reactivate a subscription.

## Event Membership Lifecycle

Event memberships are granted and revoked by workspace members with the required permission (`event.members.manage`).

Grant:

- Acting user must have permission to manage event memberships for the target event.
- Target must be an active workspace member in the same workspace as the event.
- Role must be a role with `scope = 'event'` (system or custom). System event roles are global seeded roles; custom event roles are workspace-defined roles with `scope = 'event'`, `is_system = false`.
- `event_id` is required; the event must belong to the same workspace and not be deleted.
- Reject duplicates per the unique constraint `(workspace_membership_id, event_id, role_id)`.
- Activity should be recorded (`event.membership_granted`).

Revoke:

- The event membership row is removed.
- The workspace member loses the granted event role on that event.
- Activity should be recorded (`event.membership_revoked`).

To change a member's event role on an event, revoke and grant a new event membership. There is no update mutation in MVP.

## Invariants

- Every event belongs to exactly one workspace.
- Every partner belongs to exactly one workspace.
- A user can only access a workspace through an active workspace membership.
- A workspace member has exactly one active workspace role at a time unless multi-role support is explicitly introduced.
- Workspace roles authorize workspace-scoped actions and may carry workspace-wide event permissions. The seeded Owner and Admin workspace roles carry the full operational event permission set.
- For event-scoped actions the effective permission set is the union of the workspace role's permissions and the event membership role permissions for the target event.
- `workspace_memberships.role_id` and `workspace_invitations.role_id` must reference a role with `scope = 'workspace'`.
- `event_memberships.role_id` must reference a role with `scope = 'event'` (system or custom). Roles with `scope = 'workspace'` are rejected.
- `event_memberships.event_id` is required. There are no all-events event memberships.
- Event memberships only reference active workspace memberships in the same workspace and an event in the same workspace.
- Portal contacts cannot receive workspace memberships or event memberships unless they also become workspace members.
- Workspace data must not leak across workspaces.
- Event data must not leak across workspaces.
- Partner data must not leak across workspaces.
- Portal users are not workspace members by default.
- Portal access must be scoped to one order.
- Backend permission checks are required for protected workspace actions.
- Historical activity should remain understandable even if a member is removed.

## Permissions

Workspace permissions should be explicit and action-based.

Suggested workspace-level permissions:

- View workspace
- Update workspace
- Manage workspace settings
- Deactivate workspace (Owner system role only)
- Restore workspace (Owner system role only)
- View billing
- View billing invoices
- Change billing plan
- Open billing portal
- Manage billing (reserved grouping/future helper)
- View members
- Invite members
- Update members
- Remove members
- View roles
- Manage roles
- View permissions
- View activity

Implementation uses machine-readable permission keys such as:

- workspace.view
- workspace.update
- workspace.manage_settings
- workspace.deactivate (Owner system role only; see [docs/specs/0015-workspace-deactivation-and-deletion.md](../specs/0015-workspace-deactivation-and-deletion.md))
- workspace.restore (Owner system role only; see [docs/specs/0015-workspace-deactivation-and-deletion.md](../specs/0015-workspace-deactivation-and-deletion.md))
- workspace.billing.view
- workspace.billing.view_invoices
- workspace.billing.change_plan
- workspace.billing.open_portal
- workspace.billing.manage (reserved grouping/future helper; 0020 backend resolvers use the action-specific keys above)
- workspace.members.view
- workspace.members.invite
- workspace.members.update
- workspace.members.remove
- workspace.roles.view
- workspace.roles.create
- workspace.roles.update
- workspace.roles.delete
- workspace.roles.restore
- workspace.roles.permissions.update
- workspace.permissions.view
- event.create
- event.view
- event.update
- event.archive
- event.restore
- event.delete
- event.settings.manage
- event.members.manage
- event.activity.view
- partner.view (future)
- partner.create (future)
- partner.update (future)
- partner.archive (future)
- partner.restore (future)
- partner.delete (future)
- activity.view

`event.create` is checked at workspace scope because no target event exists when an event is being created. The remaining `event.*` permissions are event-scoped: for event-scoped checks the backend unions the workspace role's permissions and the event membership role permissions for the target event. A workspace role that carries `event.update` (for example) grants that capability on every event in the workspace; the same permission held only on an event membership applies to that one event. See [users-roles-and-permissions.md](users-roles-and-permissions.md) and [events.md](events.md).

Hard delete (`partner.delete`) is not an MVP product permission. Hard delete is administrative cleanup only.

Permission naming should remain consistent across all domains.

## Default Roles

The product seeds six predefined system workspace roles. Owner and Admin carry the full set of operational event permissions, so they act on every event in the workspace through the workspace role alone. Event Creator carries only `event.create`. Guestlist Manager, Check-in Staff, and Viewer carry only `workspace.view`; their event capabilities come from event memberships.

## Owner

Highest level of workspace access.

Capabilities:

- Manage workspace
- Manage workspace settings
- Manage members
- Manage roles and permissions
- View activity
- Create events (`event.create`)
- All operational event permissions across every event in the workspace,
  including the current event, guestlist, custom-field, and item-definition
  keys.

A workspace must always have at least one Owner.

## Admin

Operational administrator.

Capabilities:

- Manage members where allowed (no role mutation)
- Manage workspace settings
- Create events (`event.create`)
- View workspace roles and permissions
- View activity
- All operational event permissions across every event in the workspace,
  including the current event, guestlist, custom-field, and item-definition
  keys.

Admin acts on every event in the workspace through the workspace role; no event memberships are required.

## Event Creator

Workspace role for users who can create events.

Workspace-scoped capabilities:

- View workspace (`workspace.view`)
- Create events (`event.create`)

Operational event capabilities come from event memberships. Creating an event does not auto-create an event membership.

## Guestlist Manager (workspace role)

Workspace-scoped capabilities:

- View workspace (`workspace.view`)

Event capabilities come from event memberships (system event role `guestlist_manager` or another event role).

## Check-in Staff (workspace role)

Workspace-scoped capabilities:

- View workspace (`workspace.view`)

Event capabilities come from event memberships (system event role `checkin_staff` or another event role).

## Viewer (workspace role)

Workspace-scoped capabilities:

- View workspace (`workspace.view`)

Event capabilities come from event memberships (system event role `viewer` or another event role).

## Data Model Notes

A workspace should support the following core records.

## Workspace Record

Suggested fields:

- `id`
- `name`
- `slug`
- `logo_file_id`
- `default_locale` (nullable workspace default for date/number formatting)
- `default_timezone` (nullable IANA timezone pre-fill value)
- `start_of_week` (nullable workspace default: `sunday` or `monday`)
- `deactivated_at` (nullable lifecycle timestamp; see Workspace
  Deactivation)
- `deactivated_by` (nullable user reference for attribution)
- `created_at`
- `updated_at`

`slug` is globally unique, URL-safe, lowercase, and generated from `name` on creation. See the Workspace Slug concept above.

No generic `status` enum is introduced for workspaces; the lifecycle
state is represented by the nullable deactivation columns above.

`logo_file_id` is a nullable foreign key to the files table (see [Files domain](files.md)). The workspace record does not store logo URLs, MIME types, or dimensions; those are looked up from the file record. The referenced file must have kind `workspace_logo`, its `workspace_id` must match the workspace, and its `event_id` and `user_id` must be null.

`default_locale`, `default_timezone`, and `start_of_week` are workspace pre-fill values. `events.timezone` remains authoritative for any saved event.

Optional future fields:

- Security settings
- Allowed email domains

Implemented in 0020 billing state lives in `workspace_billing`, not on
the `workspaces` row:

- `plan_key`
- `billing_interval`
- `stripe_customer_id`
- `stripe_subscription_id`
- `subscription_status`
- `current_period_end`
- `cancel_at_period_end`
- `over_limit`
- `last_synced_at`
- `pending_plan_key`
- `pending_interval`
- `pending_effective_at`
- `stripe_subscription_schedule_id`

## Workspace Membership Record

Stored in `workspace_memberships`. Suggested fields:

- Id
- Workspace id
- User id
- Role id (references `roles.id`; must be a role with `scope = 'workspace'`)
- Status
- Invited by (nullable; references `users.id`)
- Joined at
- Removed at
- Created at
- Updated at

## Role Record

Roles are stored in a generic `roles` table with two orthogonal fields (`scope` and `is_system`).

Suggested fields:

- Id
- Scope (`workspace` | `event`)
- Is system (boolean)
- Workspace id (null for system roles; required for custom roles)
- Key (set for system roles; null for custom roles in MVP)
- Name
- Description
- Permissions (JSONB array of permission keys; defaults to `[]`)
- Deleted at (custom roles only; system roles cannot be deleted). Role deletion sets `deleted_at`; the row is never hard-deleted.
- Created at
- Updated at

The Owner system workspace role is resolved by `(scope = 'workspace', key = 'owner')` where `is_system = true`. The Event Manager system event role is resolved by `(scope = 'event', key = 'event_manager')` where `is_system = true`.

## Role Permissions

Role permissions are stored on the role row itself as a JSONB array (`roles.permissions`).

Rules:

- `permissions` is a JSON array of permission keys from the application-defined permission catalog.
- Every permission key must exist in the catalog; unknown keys are rejected.
- Permission keys must be unique within the array.
- The same catalog applies to all role categories. System-role `permissions` arrays are seeded and read-only in MVP. Custom-role `permissions` arrays are updated through `updateRolePermissions` with replace-set semantics.

Role permission-set validation rules:

- Unknown permission keys are rejected.
- Duplicates are rejected.
- A custom role may have an empty `permissions` array only when no non-removed memberships reference it.

## Event Membership Record

Stored in `event_memberships`. Suggested fields:

- Id
- Workspace id (denormalized; matches both the workspace membership's workspace and the event's workspace)
- Event id (required; references one event)
- Workspace membership id
- Role id (references `roles.id`; must be a role with `scope = 'event'`)
- Created by (nullable; references `users.id`)
- Created at
- Updated at

No `deleted_at`. Revocation removes the row; activity captures history.

Rules:

- `event_memberships.event_id` is required. Every event membership applies to exactly one event.
- `event_memberships.role_id` must be a role with `scope = 'event'` (system or custom). Roles with `scope = 'workspace'` are rejected.
- Duplicate event memberships for the same `(workspace_membership_id, event_id, role_id)` are rejected. A member may hold more than one event role for the same event by referencing different `role_id`s.
- There are no all-events event memberships. Workspace-wide event permissions live on the workspace role.

## Workspace Partner Relation

Partners should include workspace id directly.

Partner records are described in the partners domain.

## Workspace Event Relation

Events should include workspace id directly.

Event records are described in the events domain.

## Important Behaviors

## Switching Workspaces

If a user belongs to multiple workspaces, they should be able to switch between them.

The selected workspace should determine:

- Visible events
- Visible partners
- Available members
- Available roles
- Available permissions (workspace role + applicable event memberships)
- Workspace settings
- Billing context

## Inviting Members

Only users with member invitation permission can invite new members.

The inviter selects a workspace role for the invited user (system workspace role or workspace custom role for this workspace).

Invitation acceptance creates a workspace membership. No automatic event membership is created in 0001.

## Changing Workspace Roles

Only users with role management permission can change another member's workspace role.

The system must prevent unsafe changes, such as removing the last Owner.

Workspace role changes should be recorded in activity history.

Event memberships are managed independently from workspace role.

## Removing Members

Removing a member revokes workspace access and cascade-removes the member's event memberships.

A member can also remove themselves via `leaveWorkspace` (see [docs/specs/0014-member-self-leave-and-ownership-transfer.md](../specs/0014-member-self-leave-and-ownership-transfer.md)). Self-leave is gated only by an authenticated session and an active membership in the target workspace; it shares the cascade and last-Owner protection rules with `removeWorkspaceMember`. The backend `removeWorkspaceMember` mutation still rejects self targets; self-removal goes through `leaveWorkspace` instead.

Historical activity should remain connected to the removed user where possible.

The system must prevent removing the last Owner.

## Granting an Event Membership

Granting an event membership creates an event_memberships row for an active workspace member with a chosen event role (system or custom, `scope = 'event'`) and a required `event_id`. Every event membership applies to exactly one event.

Only users with the required permission (`event.members.manage`) can grant event memberships.

The event must belong to the same workspace as the member.

## Revoking an Event Membership

Revoking an event membership removes the row.

Only users with the required permission can revoke event memberships.

The workspace member loses the granted event role on that event. They may still hold other event memberships for the same event (different role) or for other events.

Historical activity should remain understandable after revocation.

## Workspace Isolation

Every query for workspace-owned data must be scoped by workspace id or verified through a workspace-owned parent record.

Examples:

- Events must be queried by workspace.
- Partners must be queried by workspace.
- Orders must be verified through their event and workspace.
- Attendees must be verified through their event and workspace.
- Portal access must be verified through order token and event workspace.

## Billing Restrictions

Billing is implemented by
[0020 Billing & Subscription MVP](../specs/0020-billing-and-subscription-mvp.md).
Each workspace has one `workspace_billing` row. Existing workspaces
are backfilled as Free, and new workspaces insert the Free billing row
inside the workspace-creation transaction.

0020 owns billing state, usage display, Stripe Checkout / Customer
Portal integration, billing lifecycle activity, and billing emails. 0020
does **not** enforce plan limits: no event, attendee, guestlist, order,
workspace-user, import, publish, or create mutation may be blocked by
0020. Limit enforcement, `over_limit` recomputation, and hard blocking
belong to [0022 Plan Limits and Enforcement](../specs/0022-plan-limits-and-enforcement.md).

## Activity History

Important workspace-level actions should be recorded.

Examples:

- Workspace created
- Workspace updated
- Member invited
- Invitation revoked
- Member joined
- Member removed
- Member left (self-leave; see [docs/specs/0014-member-self-leave-and-ownership-transfer.md](../specs/0014-member-self-leave-and-ownership-transfer.md))
- Member role changed
- Ownership transferred (see [docs/specs/0014-member-self-leave-and-ownership-transfer.md](../specs/0014-member-self-leave-and-ownership-transfer.md)). A single `transferWorkspaceOwnership` mutation writes one `workspace.ownership_transferred` activity row plus two `workspace.member_role_changed` rows (target promoted to Owner, caller demoted) — three rows in one transaction.
- Event membership granted
- Event membership revoked
- Role created
- Role updated
- Role deleted (sets `roles.deleted_at`; row preserved)
- Role restored
- Permission set changed
- Partner created
- Event created

Activity should include:

- Actor
- Workspace
- Action type
- Timestamp
- Relevant metadata

## Security Rules

- A user without active workspace membership cannot access workspace data.
- Workspace membership must be checked before workspace data is returned.
- Permission checks must be performed before protected mutations.
- Workspace id from the client must not be blindly trusted.
- Event-scoped queries must union the user's workspace role permissions with the event membership role permissions for the target event before checking access.
- Portal access must never be treated as workspace membership.
- Sensitive workspace operations should be auditable.
- Role and permission changes should be protected by high-level permissions.

## Open Questions

- Future: Should event memberships support guestlist-scoped narrowing?
- Future: Should there be an event membership overview per member and per event?
- Future: Should partner contacts ever become workspace users, or remain portal-only?
- Future: Should workspace access support allowed email domains?
- Future: Which workspace actions should be billing-gated once billing ships?
