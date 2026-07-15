# Domain: Users, Roles, and Permissions

## Purpose

This domain defines how internal access works in Runsheet.

Users log in to Runsheet and gain access to workspaces through workspace memberships. Their workspace-scoped capabilities are determined by the workspace role on that membership.

Event-scoped capabilities are added on top of the workspace role through `event_memberships`. Each event membership references either a seeded system event role (`scope = 'event'`, `is_system = true`) or a custom event role (`scope = 'event'`, `is_system = false`), and applies to exactly one event (`event_id` is required on the membership). Workspace roles authorize workspace-scoped actions and may also grant workspace-wide event permissions (Owner and Admin carry the full set). Event memberships authorize event-scoped actions for one specific event. For event-scoped actions, the effective permission set is the union of the workspace role's permissions and the applicable event membership role permissions for that event. `event.create` is checked at workspace scope because no target event exists when an event is being created.

Both custom workspace roles and custom event roles are part of MVP. All custom roles are managed inside their workspace through generic role-management mutations gated by `workspace.roles.*` permissions.

## Core Concepts

## User

A user is a person who can log in to Runsheet.

A user account represents identity and authentication.

A user can belong to one or more workspaces through workspace memberships.

A user does not automatically have access to any workspace unless they have an active membership.

## Workspace Membership

A workspace membership connects a user to a workspace.

The membership defines:

- Which workspace the user can access
- Which workspace role the user has in that workspace
- An optional free-text **title** (job title or team, e.g. "Production", "Credentials"); display-only, max 80 characters, distinct from the workspace role
- Whether the membership is active
- When the user was invited
- When the user joined
- Whether access has been removed

The title is editable by members with `workspace.members.update` and is surfaced as the author's team on attendee remarks. It is not a permission and grants no access.

## Workspace Role

A workspace role is a named set of permissions. Roles are stored in a generic `roles` table with two orthogonal fields: `scope` (`workspace` | `event`) and `is_system` (boolean).

Role categories (derived from `scope × is_system`):

- `scope = 'workspace'`, `is_system = true` — global, seeded workspace roles. `workspace_id` is null. A stable `key` identifies each one. Visible to every workspace. Name, description, key, and permission set are read-only.
- `scope = 'workspace'`, `is_system = false` — per-workspace custom workspace roles. `workspace_id` is set. `key` is null in MVP. Visible only inside the owning workspace. Created, updated, deleted, restored, and re-permissioned by users with the `workspace.roles.*` permissions. Role deletion sets `roles.deleted_at` and never hard-deletes the row.
- `scope = 'event'`, `is_system = true` — global, seeded event roles used through event memberships. `workspace_id` is null. Visible to every workspace. Read-only in MVP.
- `scope = 'event'`, `is_system = false` — per-workspace custom event roles. `workspace_id` is set. Visible inside the owning workspace. Created, updated, deleted, restored, and re-permissioned by users with the `workspace.roles.*` permissions. Role deletion sets `deleted_at` and never hard-deletes the row.

Workspace memberships and workspace invitations reference a `role_id` that resolves to either a system workspace role or a workspace custom role for the same workspace. System event roles and event custom roles are not valid in `workspace_memberships.role_id` or `workspace_invitations.role_id`. The Owner system workspace role is identified by `(scope = 'workspace', key = 'owner')` where `is_system = true`.

A workspace role determines workspace-scoped capabilities. Workspace roles may also grant workspace-wide event permissions: a permission like `event.update` held on a workspace role grants that capability on every event in the workspace. The seeded Owner and Admin workspace roles carry the full set of operational event permissions for that reason. The seeded Event Creator role grants `event.create` only. Workspace roles that do not carry operational event permissions (Guestlist Manager, Check-in Staff, Viewer) require event memberships for any event-scoped action.

Seeded system workspace role examples:

- Owner
- Admin
- Event Creator
- Guestlist Manager
- Check-in Staff
- Viewer

## Event Membership

An event membership connects a workspace member to an event role for one specific event. `event_id` is required; every event membership applies to exactly one event. Event memberships add event-scoped capabilities on top of the workspace role.

An event membership references:

- a workspace membership (must be active and in the same workspace)
- a role — either a system event role (`scope = 'event'`, `is_system = true`) or a custom event role (`scope = 'event'`, `is_system = false`)
- an event in the same workspace (required)

A workspace member can hold multiple event memberships if they have multiple event roles, subject to the uniqueness rule: no duplicate `(workspace_membership_id, event_id, role_id)`. A member may hold more than one role for the same event by referencing different `role_id` values.

There are no all-events event memberships. If a user needs permissions across every event in the workspace, those permissions belong on their workspace role.

Revoking an event membership removes the row; activity captures history.

## System Event Role

A system event role is a seeded role used through event memberships. System event roles are global rows in `roles` with `scope = 'event'`, `is_system = true`, and a stable `key`. Their permission set is seeded read-only in MVP.

System event roles in MVP:

- Event Manager (`event_manager`) — full operational event permissions,
  including the current event, guestlist, custom-field, and item-definition
  permission keys.
- Guestlist Manager (`guestlist_manager`) — guestlist/custom-field operations
  for the event; no item-definition management keys in `0027`.
- Check-in Staff (`checkin_staff`) — `event.view`. Future check-in /
  item-issue permissions added by later specs.
- Viewer (`viewer`) — read-only event access, including `item.view` after
  `0027`.

## Custom Event Role

A custom event role is a role with `scope = 'event'`, `is_system = false`. Custom event roles are workspace-defined reusable role definitions and are part of MVP.

Properties:

- `workspace_id` is set. There is no `event_id` on the role itself.
- `is_system = false`. `key` is null.
- `permissions` is a JSONB array of event-scoped permission keys only. Workspace-only keys are rejected.
- Custom event roles are visible inside the owning workspace and can be assigned to event memberships for any event in that workspace.
- Deletion sets `deleted_at` and never hard-deletes the row. Deleting a custom event role is rejected while any `event_memberships` row references it. Deleted custom event roles cannot be assigned to new memberships.
- Restore clears `deleted_at`. Restore fails if a non-deleted custom event role with the same case-insensitive name exists in the same workspace and scope.

Custom event role CRUD is gated by the `workspace.roles.*` permissions (workspace-scoped check).

## Event Member

An event member is a workspace member with one or more event memberships for the relevant event. A workspace member who holds workspace-wide event permissions through their workspace role can act on every event in the workspace; in that case, no event memberships are required and the user is "an event member" of every event in the workspace by virtue of the workspace role.

## Permission

A permission is a specific capability.

Permissions are assigned to roles. Users receive permissions through their workspace role (for workspace-scoped actions, and for any workspace-wide event permissions the role carries) and through event memberships (each granting one event role on one specific event).

Examples:

- workspace.members.invite
- event.create
- partner.update
- order.approve
- attendee.update
- checkin.perform

## Actor

An actor is the entity performing an action.

Actors may be:

- Internal user
- Partner contact through portal access
- System process

This domain focuses on internal users. Portal actors are described in the portal and orders domains.

## Ownership and Boundaries

## User Boundary

A user account is global.

A user can exist without belonging to a workspace, but cannot access workspace data until they have an active workspace membership.

## Workspace Boundary

Workspace roles are scoped to a workspace.

A user can have different workspace roles in different workspaces.

Example:

- User is Owner in Workspace A
- User is Viewer in Workspace B

## Event Boundary

Events do not own workspace roles.

Event-scoped capabilities come from two sources: workspace role permissions (which apply workspace-wide) and event memberships (which apply to one specific event). The backend unions both sources when evaluating event-scoped checks. Event memberships reference system event roles or custom event roles.

## Portal Boundary

Partner contacts using order portal links are not workspace users by default.

A portal link does not create a user account.

A portal link does not grant workspace membership.

Portal authorization is scoped to the order token and is handled separately from internal user authorization.

## Lifecycle

## User Registration

A user can register directly or as part of accepting a workspace invitation.

Registration should create the user account, but not automatically create access to unrelated workspaces.

## Login

A user logs in with email and password. After login the system loads the user profile and available workspace memberships, and issues an HttpOnly access cookie plus a signed refresh cookie. Subsequent requests carry the cookies via `credentials: "include"`.

### Authentication, sessions, and password management

- Sessions are tracked in `auth_sessions` and exposed through `myActiveSessions`, `revokeSession`, and `revokeAllOtherSessions` (see [docs/specs/0012-session-management.md](../specs/0012-session-management.md)).
- Password identity lives in `auth_identities` (`provider = "password"`); credentials are normalized via `normalizeEmail`, never compared against `users.email` directly.
- Password reset is enumeration-safe and uses single-use hashed tokens persisted in `password_resets`; password change in the account dialog Password tab requires the current password and revokes all other sessions (see [docs/specs/0011-password-reset-and-password-change.md](../specs/0011-password-reset-and-password-change.md)).
- The engineering view of the auth surface — cookie attributes, refresh rotation, redaction list, deferred CSRF status — lives in [docs/dev/auth.md](../dev/auth.md). The domain doc here covers product behavior only.

## Workspace Selection

If a user belongs to multiple workspaces, the user selects the active workspace.

The active workspace determines which data and permissions are available.

## Invitation

A workspace member with permission can invite a user by email.

Invitation flow:

1. Existing member enters email address.
2. Existing member selects a workspace role.
3. System creates an invitation.
4. Invited user receives an email.
5. Invited user accepts.
6. User account is created or matched.
7. Workspace membership becomes active.

Invitation rules:

- An invitation token is bound to the invited email address. Accepting with a different email address is not allowed.
- Workspace invitations expire 14 days after they are sent. Expired invitations cannot be accepted; the inviter must send a new invitation.
- An invitation primarily assigns a workspace role. Optional event grants (per [docs/specs/0008-workspace-invitation-event-grants.md](../specs/0008-workspace-invitation-event-grants.md)) are validated at invite time and materialized into event memberships at accept time. Stale grants (deleted role, archived event) are skipped without partial-failure error.

## Membership Activation

A membership becomes active when the invited user accepts the invitation or is directly added by an authorized user.

Active members can access the workspace according to their workspace role. Members whose workspace role does not include operational event permissions cannot operate inside existing events until at least one event membership is granted to them. Members whose workspace role does include operational event permissions (Owner, Admin, or a custom workspace role with those permissions) can act on every event in the workspace by virtue of the workspace role.

## Role Change

A workspace member's workspace role can be changed by an authorized user.

Role changes should be recorded in activity history.

The system should prevent unsafe changes, such as removing the last owner.

Event memberships are managed separately through `grantEventMembership` and `revokeEventMembership`. To change a member's event role, revoke and grant.

## Membership Removal

A member can be removed by another member with the appropriate permission, or remove themselves via `leaveWorkspace` (see [docs/specs/0014-member-self-leave-and-ownership-transfer.md](../specs/0014-member-self-leave-and-ownership-transfer.md)). Self-leave is gated only by an authenticated session and an active membership in the target workspace.

Removed members lose workspace access. Removal is final in MVP; a removed member cannot be restored. Removal cascade-removes the member's event memberships. A removed membership does not block a future invitation for the same user — accepting creates a new membership row.

Historical activity should still reference the original user where possible.

## Invariants

- A user can belong to multiple workspaces.
- A user accesses a workspace only through an active workspace membership.
- A workspace membership belongs to exactly one user and one workspace.
- A workspace membership has exactly one active workspace role unless multi-role support is explicitly introduced.
- Workspace roles authorize workspace-scoped actions and may also grant workspace-wide event permissions. Workspace-scoped event permissions apply to every event in the workspace.
- For event-scoped actions the effective permission set is the union of the workspace role's permissions and the applicable event membership role permissions for that event.
- `workspace_memberships.role_id` and `workspace_invitations.role_id` must reference a role with `scope = 'workspace'`. Roles with `scope = 'event'` are rejected.
- `event_memberships.role_id` must reference a role with `scope = 'event'` (either system or custom). Roles with `scope = 'workspace'` are rejected.
- `event_memberships.event_id` is required. Every event membership applies to exactly one event. There are no all-events event memberships.
- Event memberships only reference active workspace memberships in the same workspace and an event in the same workspace.
- Portal users cannot receive workspace memberships or event memberships unless they also become workspace members.
- Backend permission checks are required for protected actions.
- Frontend permission checks are not a security boundary.
- A portal link does not grant workspace membership.
- The system must always preserve at least one Owner-system-workspace-role membership per workspace.
- Role and permission changes must be auditable.
- Users must not access data from workspaces where they do not have active membership.

## Default Workspace Roles

The product seeds the following system workspace roles. Workspace roles may carry workspace-wide event permissions; Owner and Admin do, and act on every event in the workspace through their workspace role alone. Other seeded workspace roles (Event Creator, Guestlist Manager, Check-in Staff, Viewer) carry no operational event permissions on the workspace role; they receive event-specific capabilities via event memberships.

## Owner

The Owner workspace role has the highest level of access.

Capabilities:

- Manage workspace
- Manage workspace settings
- Manage members
- Manage roles and permissions
- View activity
- Create events (`event.create`)
- All operational event permissions across every event in the workspace,
  including current event, guestlist, custom-field, and item-definition keys.

Owner does not need event memberships to operate on events; the workspace role already grants those permissions workspace-wide.

Rules:

- A workspace must always have at least one Owner.
- Owners must not be removed if they are the last Owner.
- Ownership transfer is explicit: it goes through the dedicated
  `transferWorkspaceOwnership` mutation, which atomically swaps the
  Owner role onto the target and demotes the caller to a chosen
  workspace role in a single transaction. See
  [docs/specs/0014-member-self-leave-and-ownership-transfer.md](../specs/0014-member-self-leave-and-ownership-transfer.md).

## Admin

An Admin manages the workspace operationally.

Capabilities:

- Manage workspace
- Manage workspace settings
- Manage members
- View workspace roles and permissions (no role mutation)
- View activity
- Create events (`event.create`)
- All operational event permissions across every event in the workspace,
  including current event, guestlist, custom-field, and item-definition keys.

Admin acts on every event in the workspace through the workspace role; no event memberships are required.

## Event Creator

The Event Creator workspace role authorizes creating events. It is workspace-scoped.

Workspace-scoped capabilities:

- View workspace (`workspace.view`)
- Create events (`event.create`)

Operational event capabilities for events the user creates come from event memberships granted to them. Creating an event does not auto-create an event membership.

## Guestlist Manager (workspace role)

A workspace member with the Guestlist Manager workspace role has minimal workspace-level visibility:

- View workspace (`workspace.view`)

Guestlist Manager event capabilities are supplied by event memberships (system event role `guestlist_manager` or another event role).

## Check-in Staff (workspace role)

A workspace member with the Check-in Staff workspace role has minimal workspace-level visibility:

- View workspace (`workspace.view`)

Check-in Staff event capabilities are supplied by event memberships (system event role `checkin_staff` or another event role).

## Viewer (workspace role)

A workspace member with the Viewer workspace role has minimal workspace-level visibility:

- View workspace (`workspace.view`)

Viewer event capabilities are supplied by event memberships (system event role `viewer` or another event role).

## System Event Roles

System event roles supply event-scoped permissions through event memberships. They are seeded read-only in MVP.

## Event Manager (event role)

Permissions: `event.view`, `event.update`, `event.archive`, `event.restore`, `event.delete`, `event.settings.manage`, `event.members.manage`, `event.activity.view`, and the current domain-management keys for the event. For `0027`, Event Manager receives `item.view`, `item.create`, `item.update`, `item.archive`, `item.restore`, and `item.reorder`.

An Event Manager event membership grants full operational management of the assigned event.

## Guestlist Manager (event role)

Permissions include guestlist/custom-field event operations after `0026`. `0027` does not grant item-definition keys to Guestlist Manager.

A Guestlist Manager event membership grants attendee and guestlist operations for the relevant event when those domains are implemented.

## Check-in Staff (event role)

Permissions in MVP: `event.view`. Future check-in / item-issue permissions added by later specs.

A Check-in Staff event membership grants check-in operations for the relevant event when those domains are implemented.

## Viewer (event role)

Permissions: `event.view`, `event.activity.view`, and `item.view` after `0027`.

A Viewer event membership grants read-only access to the relevant event.

## Permission Model

Permissions should be explicit, action-based, and stable.

Recommended naming format:

domain.resource.action

Examples:

- workspace.members.invite
- event.create
- attendee.update
- order.approve
- checkin.perform

Permissions should be checked in backend handlers and domain services before protected actions are executed. Workspace-scoped permissions are evaluated against the workspace role. Event-scoped permissions are evaluated against the union of the workspace role's permissions and the applicable event membership role permissions for the target event. Workspace role event permissions therefore apply to every event in the workspace; event membership role permissions apply only to the assigned event.

## Suggested Permission Groups

## Workspace Permissions

- workspace.view
- workspace.update
- workspace.manage_settings
- workspace.deactivate (Owner system role only; see [docs/specs/0015-workspace-deactivation-and-deletion.md](../specs/0015-workspace-deactivation-and-deletion.md))
- workspace.restore (Owner system role only; see [docs/specs/0015-workspace-deactivation-and-deletion.md](../specs/0015-workspace-deactivation-and-deletion.md))
- workspace.billing.view
- workspace.billing.view_invoices
- workspace.billing.change_plan
- workspace.billing.open_portal
- workspace.billing.manage (reserved grouping/future helper; 0020 backend resolvers use action-specific keys)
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

## Event Permissions

- event.create
- event.view
- event.update
- event.archive
- event.restore
- event.delete
- event.settings.manage
- event.members.manage
- event.activity.view
`event.create` is checked at workspace scope because no target event exists when an event is being created. All other `event.*` permissions are event-scoped and are evaluated against the union of the workspace role's permissions and the event membership role permissions for the target event. Role management uses `workspace.roles.*` (workspace-scoped) for both workspace and event custom roles.

## Partner Permissions (future)

These keys are reserved for future partner and partner-contact specs. None are currently checked in code.

- partner.view
- partner.create
- partner.update
- partner.archive
- partner.restore
- partner.delete
- partner.contacts.manage

## Guestlist Permissions

Introduced by spec `0026`. These keys are event-scoped and are evaluated
through the union of workspace-role operational event permissions and the
user's event membership role for the target event.

- guestlist.view
- guestlist.create
- guestlist.update
- guestlist.archive
- guestlist.restore
- guestlist.reorder
- guestlist.custom_fields.view
- guestlist.custom_fields.manage

Hard delete (`guestlist.delete`) is not an MVP product permission. Guestlist and
custom-field definition activity visibility uses the existing
`event.activity.view` permission.

## Attendee Permissions (future)

Reserved for future attendee specs.

- attendee.view
- attendee.create
- attendee.update
- attendee.delete
- attendee.restore
- attendee.remarks.manage
- attendee.related.manage
- attendee.activity.view

## Item Permissions

Item-definition permissions introduced by `0027`:

- item.view
- item.create
- item.update
- item.archive
- item.restore
- item.reorder

Implemented by the assigned-item and check-in specs (0032/0035):

- item.assign — assign and remove assigned items (incl. the check-in
  surface's "extra item", which is the plain assign)
- item.approve — the whole review lifecycle: approve, decline, revoke,
  restore, and quantity reduction of assigned items
- item.issue — issue and undo-issue

Reserved for future download and portal specs:

- item.download
- item.activity.view

The finer-grained names once sketched here (`item.request`, `item.decline`,
`item.revoke`, `item.extra.add`) were collapsed into `item.approve` /
`item.assign` when 0032 landed and are not part of the implemented catalog
(`packages/auth/src/permissions/permissions.constants.ts`).

Hard delete (`event.delete`, `partner.delete`, `guestlist.delete`, `attendee.delete`, `item.delete`) is not an MVP product permission. Hard delete is administrative cleanup only.

## Order Permissions (future)

Reserved for future order specs.

- order.view
- order.create
- order.update
- order.send
- order.close
- order.approve
- order.decline
- order.request_changes
- order.activity.view

## Approval Permissions (future)

Reserved for future approval-mode specs.

- approval.view
- approval.attendees.manage
- approval.items.manage
- approval.orders.manage

## Check-in Permissions

Implemented by the check-in spec (0035):

- checkin.view
- checkin.perform
- checkin.undo

Item issuing on the check-in surface is gated by `item.issue` and extra-item
adds by `item.assign` — the separate `checkin.items.issue` /
`checkin.items.extra_add` names sketched earlier were never adopted.

## Report Permissions (future)

Reserved for future reporting specs.

- report.view
- report.export

## Activity Permissions

- activity.view
- activity.export (future)

## Authorization Rules

## Backend Enforcement

Workspace-scoped action authorization sequence:

1. Authenticate user.
2. Resolve the user's active workspace membership for the target workspace.
3. Load the workspace role's permissions.
4. Check the required workspace permission. Deny if missing.

Event-scoped action authorization sequence:

1. Authenticate user.
2. Resolve the user's active workspace membership for the target workspace.
3. Verify the target event belongs to that workspace.
4. Load workspace role permissions for the membership.
5. Load event memberships for `(workspace_membership_id, event_id)` and union their event role permissions.
6. Union the workspace role permissions and the event membership role permissions.
7. Check the required event permission against the union. Deny if missing.

Workspace role event permissions apply to every event in the workspace. Owner and Admin carry the full operational event permission set on the workspace role, so they can act on every event without event memberships. Event membership role permissions apply only to the assigned event.

The action must also be valid for the target record state.

## Frontend Enforcement

The frontend may use permissions to:

- Hide navigation items
- Disable buttons
- Show access messages
- Avoid unnecessary requests

Frontend permission checks do not replace backend checks.

## Workspace Context

Most internal requests should run inside an active workspace context.

The backend should not trust workspace id from the client without verifying membership.

## Event Context

Event-scoped actions must run inside both workspace and event context.

The backend verifies that the target event belongs to the workspace, loads the workspace role's permissions, loads the event memberships for `(workspace_membership_id, event_id)`, unions both permission sets, and checks the required permission against that union.

## Record Ownership Checks

Access to records should be verified through their ownership chain.

Examples:

- Attendee access is verified through attendee to event to workspace.
- Order access is verified through order to event to workspace.
- Item access is verified through item to event to workspace.
- Partner access is verified directly through workspace.
- Guestlist access is verified through guestlist to event to workspace.

## Portal Exclusion

Portal access is not internal authorization.

Portal access should not use workspace roles.

Portal actions should be authorized through portal token, order settings, order state, and allocation rules.

## Data Model Notes

## User Record

Suggested fields:

- Id
- Email
- First name
- Last name
- Avatar file id
- Email verified at (nullable timestamp for the current `email`; set by
  the email-verification flow)
- Language (`user_language` enum; currently only `en`)
- Timezone (IANA name; nullable)
- Created at
- Updated at

`avatar_file_id` is a nullable foreign key to the files table (see [Files domain](files.md)). The user record does not store avatar URLs, MIME types, or dimensions; those are looked up from the file record.

The referenced file must have kind `user_avatar` and `user_id` matching the user. The avatar file is user-scoped: it does not require `workspace_id` and does not require `event_id`. A user uploads, replaces, or removes their own avatar regardless of workspace context. Avatar visibility follows user and profile visibility rules, not workspace event access.

`email_verified_at` records when the current `users.email` value was
verified. It is nullable for existing accounts and is cleared or reset
only by future email-change flows that mutate `users.email`; verification
does not grant workspace access and does not create workspace activity rows.

`language` is validated through `@runsheet/validation`'s user-language Zod enum and persisted via the `user_language` Postgres enum. `timezone` is a nullable IANA timezone string validated server-side via `new Intl.DateTimeFormat(undefined, { timeZone: value })`. Both back `me.language` / `me.timezone` GraphQL fields and the account-dialog Profile tab; see [docs/specs/0009-user-account-and-profile.md](../specs/0009-user-account-and-profile.md).

Optional future fields:

- Status (e.g. active / disabled)
- Last login at
- Two-factor authentication status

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

Statuses in MVP:

- Active
- Removed

The membership row is created at invitation accept time with `status = "active"`. There is no `invited` membership status in MVP; pending invitations live in `workspace_invitations` until accepted.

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
- Duplicate event memberships for the same `(workspace_membership_id, event_id, role_id)` are rejected. A member can hold multiple distinct roles for the same event by referencing different `role_id`s.
- There are no all-events event memberships. Workspace-wide event permissions live on the workspace role.

## Role Record

Roles are stored in a generic `roles` table with two orthogonal fields (`scope` and `is_system`) that together define four role categories.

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

The seeded system roles use stable keys. System workspace roles: `owner`, `admin`, `event_creator`, `guestlist_manager`, `checkin_staff`, `viewer`. System event roles: `event_manager`, `guestlist_manager`, `checkin_staff`, `viewer`. The Owner system workspace role is resolved by `(scope = 'workspace', key = 'owner')` where `is_system = true`.

## Role Permissions

Role permissions are stored on the role row itself as a JSONB array (`roles.permissions`).

Rules:

- `permissions` is a JSON array of permission keys from the application-defined permission catalog.
- Every permission key must exist in the catalog; unknown keys are rejected on write.
- Permission keys must be unique within the array.
- The same catalog applies to all role categories. System-role `permissions` arrays are seeded and read-only in MVP. Custom-role `permissions` arrays are updated through `updateRolePermissions` with replace-set semantics.

Role permission-set validation:

- Unknown permission keys are rejected.
- Duplicates are rejected.
- A custom role may have an empty `permissions` array only when no non-removed memberships reference it.

## Invitation Record

Stored in `workspace_invitations`. The membership row is created at accept time, so invitations and memberships are separate records in MVP.

Suggested fields:

- Id
- Workspace id
- Email (normalized lowercase)
- Role id (references `roles.id`; must be a role with `scope = 'workspace'`)
- Token hash (HMAC-SHA256 of the raw token; the raw token is never stored)
- Invited by (references `users.id`)
- Expires at
- Accepted at
- Accepted by (nullable; references `users.id`)
- Revoked at
- Event grants (JSONB array of `{ event_id, role_id, granted_by, granted_at }` entries, defaulting to `[]`; validated at invite, materialized into event memberships at accept time; stale entries are skipped without partial-failure error)
- Created at
- Updated at

The raw invitation token is exactly 24 base64url characters and is shown or sent at most once. Lookups use the 24-character hash; the raw value is never persisted, logged, or returned to ordinary clients in production.

See [docs/specs/0008-workspace-invitation-event-grants.md](../specs/0008-workspace-invitation-event-grants.md) for the event-grants payload, accept-time materialization, and stale-grant handling.

## Important Behaviors

## Checking a Permission

A permission check should answer:

Can this authenticated user perform this action on this target record inside this workspace, and where applicable inside this event?

For workspace-scoped actions the check follows the workspace-scoped sequence in §Backend Enforcement. For event-scoped actions it follows the event-scoped sequence: union the workspace role's permissions with the event membership role permissions for the target event, then check the required permission against that union.

The check should also consider target record state and special safety rules.

## Examples

- Owner can manage every event in the workspace because the Owner workspace role carries the full set of operational event permissions. No event memberships are needed.
- An Admin invited later inherits the same workspace-wide operational event permissions through the Admin workspace role.
- A workspace member with the `event_creator` workspace role can create events. After creating event X, they still cannot view event X until granted an event membership for it.
- A workspace member assigned a Check-in Staff event membership for event A can perform check-in for event A but cannot see event B without an event membership for B.
- A workspace member with the Viewer workspace role plus an Event Manager event membership for event A can manage event A but has no event-scoped permissions on event B.

## Changing a Workspace Role

When a user's workspace role is changed:

- The acting user must have permission to manage roles or members.
- The target member must belong to the workspace.
- The new role must be a system workspace role or a workspace custom role for this workspace.
- The system must prevent removing the last Owner.
- Activity should be recorded.

## Granting an Event Membership

When granting an event membership:

- The acting user must have `event.members.manage` for the target scope.
- The target workspace membership must be active and in the same workspace.
- The role must be a role with `scope = 'event'` (system or custom).
- `event_id` is required; the event must belong to the same workspace and not be deleted.
- Reject duplicates per the unique constraint `(workspace_membership_id, event_id, role_id)`.
- Activity should be recorded (`event.membership_granted`).

## Revoking an Event Membership

When revoking an event membership:

- The acting user must have `event.members.manage` for the target scope.
- The row is removed.
- Activity should be recorded (`event.membership_revoked`).

To change a member's event role, revoke and grant. There is no update mutation in MVP.

## Inviting a User

When inviting a user:

- Acting user must have invite permission.
- Email must be valid.
- Role must be a role with `scope = 'workspace'` (system or non-deleted custom) for this workspace.
- Duplicate active workspace memberships should be prevented.
- Existing pending invitations should be reused or replaced based on product rules.
- Invitation email should be sent.
- Activity should be recorded.

## Accepting an Invitation

When accepting an invitation:

- Token must be valid.
- Invitation must not be expired or revoked.
- User account must exist or be created.
- Workspace membership must become active.
- No automatic event membership is created in 0001.
- Activity should be recorded.

## Deleting or Removing a User

User deletion and workspace removal are separate concepts.

Removing a user from a workspace removes access to that workspace only and cascade-removes the member's event memberships.

Deleting a global user account is a separate account lifecycle decision and should be handled carefully.

## Security Rules

- Never authorize by user id alone.
- Always include workspace membership in authorization.
- Always verify target record belongs to the workspace.
- Event-scoped actions must union the workspace role permissions with the event membership role permissions for the target event before checking the required permission.
- Query filters must respect workspace role event permissions and event memberships.
- Do not rely on frontend filtering for event access.
- Never trust client-provided role or permission claims.
- Never expose all workspace data just because a user is authenticated.
- Never treat portal token access as workspace membership.
- Prevent privilege escalation through role updates.
- Prevent users from removing or demoting the last Owner.
- Record role, permission, invitation, workspace-membership, and event-membership changes in activity history.

## Activity Log

Suggested activity log entries:

- User registered
- User logged in
- Workspace member invited
- Workspace invitation revoked
- Workspace invitation accepted
- Workspace member role changed
- Workspace member removed
- Workspace member left (self-leave; see [docs/specs/0014-member-self-leave-and-ownership-transfer.md](../specs/0014-member-self-leave-and-ownership-transfer.md))
- Workspace ownership transferred (see [docs/specs/0014-member-self-leave-and-ownership-transfer.md](../specs/0014-member-self-leave-and-ownership-transfer.md))
- Role created
- Role updated
- Role deleted (sets `roles.deleted_at`; row preserved)
- Role restored
- Role permissions changed
- Event membership granted
- Event membership revoked
- Permission denied (where useful)

Activity should include:

- Actor
- Workspace
- Target user, member, or event membership
- Action type
- Timestamp
- Relevant metadata

## Open Questions

- Future: Should the permission catalog itself become editable per workspace (`workspace.permissions.manage`)?
- Future: Should two-factor authentication be required for owners?
- Future: Should some attendee fields require separate sensitive-data permissions?
- Future: Should event memberships support guestlist-scoped narrowing?
- Future: Should there be an event membership overview per member and per event?
