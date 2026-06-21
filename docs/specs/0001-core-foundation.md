# Core Foundation

## Status

shipped
0 
This spec is the implemented baseline. Use it for historical context and
domain intent, but use the current codebase as the source of truth when this
document conflicts with implementation.

## Audit notes (2026-05-21)

- Final status: `shipped`.
- Evidence: full schema under
  [apps/api/src/db/schema/](../../apps/api/src/db/schema) (workspaces,
  roles, workspace-memberships, workspace-invitations,
  event-memberships, events, event-dates, activity-log); permission
  catalog at
  `apps/api/src/core/permissions/permissions.constants.ts` with
  `stacked-roles.integration.test.ts` and `permissions.test.ts`;
  role seeder + tests at `apps/api/src/db/seeders/roles.ts` and
  `roles.integration.test.ts`; all foundational mutations under
  `apps/api/src/modules/{workspaces,events}/mutations/` with
  matching `resolvers.integration.test.ts` files.
- Remaining gaps: none material.

## Context

Runsheet's MVP needs a foundational data and access model before any operational domain (guestlists, attendees, orders, items, templates, briefing pages, check-in, reports) can be built.

This spec covers:

- The workspace as the top-level data and access boundary.
- A generic `roles` table with two scopes (`workspace`, `event`) and a separate `is_system` boolean that supports seeded system roles, workspace-scoped custom roles, and event-scoped custom roles from MVP.
- Role permissions stored as a JSONB array on the role row (`roles.permissions`), sourced from an application-defined permission catalog.
- Stacked roles: a workspace member has one workspace role through `workspace_memberships.role_id` and zero or more event-specific roles through `event_memberships`. `event_memberships.event_id` is required; every event membership applies to exactly one event. Workspace roles authorize workspace-scoped actions and may also grant workspace-wide event permissions. Event memberships authorize event-scoped actions for one specific event and may reference either a seeded system event role (`scope = 'event'`, `is_system = true`) or a custom event role (`scope = 'event'`, `is_system = false`). Custom event roles are workspace-defined role definitions reusable across events in the same workspace; they become event-specific only when assigned through `event_memberships`. For event-scoped actions, the effective permission set is the union of the workspace role's permissions and the applicable event membership role permissions for that event. `event.create` is workspace-scoped because no target event exists yet.
- Workspace memberships and the workspace-level authorization model.
- Workspace invitations bound to email and protected by hashed tokens.
- The event as the operational context, with explicit `status` lifecycle, schedule via event dates (each a scheduled time window with `starts_at` and `ends_at`), and event-specific capabilities supplied through event memberships.
- The minimal activity-event table needed to record state changes inside this scope.

Authentication, the `User` record, and refresh/logout already exist ([apps/api/src/db/schema/users.ts](../../apps/api/src/db/schema/users.ts), [apps/api/src/modules/auth/](../../apps/api/src/modules/auth/)). Auth uses HttpOnly `rs_access` and `rs_refresh` cookies (no token returned in any response body — `login`/`register`/`refresh`/`logout` all return success payloads) and the GraphQL `me` query throws `UNAUTHENTICATED` when not authenticated. See [docs/dev/auth.md](../dev/auth.md) for the full token lifecycle and security notes. The rest of this spec records the implemented core foundation so subsequent domain specs can build on a stable foundation.

File-related concerns are deferred to `docs/specs/0004-files-and-media.md`.

## Goals

- Make a workspace the top-level data boundary for every other domain.
- Let an authenticated user create a workspace and become its Owner.
- Seed system workspace roles (`owner`, `admin`, `event_creator`, `guestlist_manager`, `checkin_staff`, `viewer`) and system event roles (`event_manager`, `guestlist_manager`, `checkin_staff`, `viewer`).
- Provide custom role CRUD (both workspace-scope and event-scope) gated by `workspace.roles.*` permissions.
- Let an authorized member invite a user by email with a 14-day expiring invitation bound to that email, assigning a `role_id`.
- Let an invited user accept the invitation and become an active member.
- Let a member with the required permission update memberships (role change, remove) under last-owner protection and Owner-target protection.
- Let a member with the required permission create, update, archive, restore, and delete events in the workspace.
- Let a member manage event dates (time windows) so an event can move from draft to active.
- Let a member with the required permission grant and revoke event memberships.
- Make every protected backend action go through the canonical authorization sequence (workspace-scoped or event-scoped).
- Record the activity log entries that explain each state change.
- Keep raw secrets out of storage, logs, and activity metadata. In production, the raw invitation token is delivered via email only.

## Non-Goals / Out of Scope

- The Files table and any `*_file_id` foreign keys. Deferred to `docs/specs/0004-files-and-media.md`. The existing `users.avatar` text column is left untouched.
- Optional user fields (`users.status`, `users.last_login_at`).
- A generic workspace `status` enum. Workspace deactivation is
  represented by the explicit nullable lifecycle columns
  `workspaces.deactivated_at` and `workspaces.deactivated_by`
  added by
  [0015-workspace-deactivation-and-deletion.md](0015-workspace-deactivation-and-deletion.md);
  no `workspaces.status` enum is introduced.
- Workspace member disable/enable. Workspace membership statuses in MVP are only `active` and `removed`; there is no `disabled_at`, `DISABLED` status, or `disable`/`enable` mutation.
- Guestlists, custom fields, attendees, partners, orders, items, templates, briefing pages, check-in, reports, billing.
- Multiple workspace roles per workspace membership.
- All-events event memberships. Workspace-wide event permissions are expressed by giving the workspace role those permissions (as Owner and Admin do); they are not modeled as a nullable `event_memberships.event_id`.
- Order portals and portal tokens.
- Hard delete as a product action. The only `*.delete` permission key introduced in this spec is `workspace.roles.delete`, which gates a product-level role deletion implemented as a soft delete (sets `roles.deleted_at`; never hard-deletes the row). No hard-delete permission keys are exposed.
- Delete restore for events. `deleteEvent` is final from the product perspective in MVP.
- ~~A "leave workspace" self-removal mutation.~~ Resolved: implemented
  by [0014-member-self-leave-and-ownership-transfer.md](0014-member-self-leave-and-ownership-transfer.md).
- Allowed-email-domain policies, two-factor authentication, user-level locale/timezone preference, billing/subscription state. Workspace-level `default_timezone`, `default_locale`, and `start_of_week` are introduced by [0016-workspace-default-preferences.md](0016-workspace-default-preferences.md); no broader preferences object is introduced here.

## Product Docs Consulted

- [docs/README.md](../README.md)
- [docs/product/mvp.md](../product/mvp.md)
- [docs/product/glossary.md](../product/glossary.md)
- [docs/product/core-flows.md](../product/core-flows.md)

## Domain Docs Consulted

- [docs/domains/workspaces.md](../domains/workspaces.md)
- [docs/domains/users-roles-and-permissions.md](../domains/users-roles-and-permissions.md)
- [docs/domains/events.md](../domains/events.md)
- [docs/domains/activity.md](../domains/activity.md)
- [docs/ai/CONVENTIONS.md](../ai/CONVENTIONS.md)
- [docs/ai/AGENTS.md](../ai/AGENTS.md)

## Decisions Applied

- **Workspace, not organization.** Top-level boundary is `workspace`.
- **Generic `roles` table with two scopes.** `scope ∈ {workspace, event}`. `is_system` boolean distinguishes seeded system roles from workspace-defined custom roles. MVP seeds system workspace roles and system event roles; custom workspace roles and custom event roles are workspace-owned.
- **Role-to-permission mapping is DB-backed.** Permission keys remain application-defined constants.
- **Stacked roles for event authorization.** Workspace role permissions authorize workspace-scoped actions and may also grant workspace-wide event permissions. Event memberships authorize event-scoped actions for one specific event. For event-scoped actions, the effective permission set is the union of the workspace role's permissions and the applicable event membership role permissions for that event. Workspace-wide event permissions belong on the workspace role; there are no all-events event memberships.
- **`event_memberships.event_id` is required.** Every event membership applies to exactly one event. There is no `NULL = all events` semantics.
- **Custom role CRUD is gated by `workspace.roles.*` permissions.** The same role-management mutations handle both workspace and event custom roles. Owner-only in MVP. Admin gets `workspace.roles.view` and `workspace.permissions.view` for read-only visibility.
- **One active workspace role per workspace membership. Multiple event memberships per workspace membership are allowed**, one per `(event_id, role_id)`.
- **Owner-target protection.** Member-management actions targeting Owner-system-role members require an Owner caller. The Owner system workspace role is resolved by `(key = 'owner', scope = 'workspace', is_system = true)`.
- **Last-owner protection** counts active memberships referencing the Owner system workspace role only.
- **Self-removal blocked.** `removeWorkspaceMember` rejects when caller is target.
- **Invitation token bound to email** with 14-day expiry. Re-invite is revoke-and-resend.
- **Event `status` is stored** with values `draft`, `active`, `archived`. Schedule display states (`UPCOMING`, `CURRENT`, `PAST`) are derived from `event_dates` when `status = "active"` and the event has ≥1 date.
- **Event date is a time window.** Each `event_dates` row has `starts_at` and `ends_at` (both timestamptz). An event date can span any portion of a day or multiple days. `ends_at > starts_at`.
- **Event timezone is required.** An event must have ≥1 event date before leaving `draft`.
- **Bootstrap.** Workspace creation creates the Owner workspace membership. No event membership is created. The Owner workspace role's permissions already grant workspace-wide operational event permissions, so the creator can operate on every event in the workspace by virtue of their workspace role.
- **Deleted events are immutable** for every status and event-date mutation.
- **Archived events are read-only** except for `restoreEvent` and `deleteEvent`.
- **Raw invitation tokens are never stored.** Production never returns them to ordinary clients.
- **Activity uses canonical types** from [docs/domains/activity.md](../domains/activity.md).
- **Hard delete is not a product action in MVP.**
- **Custom role visibility.** Custom workspace roles are only visible inside their workspace. Custom event roles are visible inside their workspace. System workspace roles and system event roles are visible to every workspace.

## Data Model Changes

All new tables live in `apps/api/src/db/schema/` and are re-exported from `apps/api/src/db/schema/index.ts`. Repositories live in `apps/api/src/db/repositories/<entity>.repo.ts`. Field names are snake_case.

Where this spec lists allowed values for a column, implementation may use either a `text` column with application-level validation or a database enum, following the existing project convention.

Foreign-key naming convention:

- Entity-id columns keep the entity name: `workspace_id`, `event_id`, `user_id`, `role_id`, `actor_user_id`.
- FK columns pointing at users for relationship roles use short forms: `invited_by`, `accepted_by`, `created_by`, `updated_by`.

### `users`

Unchanged in this spec.

### New: `workspaces`

Fields:

- `id` uuid primary key
- `name` text not null
- `slug` text not null, unique
- `created_at`, `updated_at` timestamptz not null

Indexes:

- unique on `slug`.

Validation:

- `name` 1–80 chars after trim.
- `slug` globally unique, URL-safe, 1–60 chars, regex `^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$`. Generated from `name`; editable by `workspace.update`.

Slug semantics:

- User-facing; may appear in URLs; globally unique. Changing it does not change workspace identity.
- `workspaces.id` is the stable identifier.
- Slug is not an authorization boundary.

No `status` column on workspaces. No file-id column. Workspace
deactivation is represented only by the nullable
`deactivated_at` / `deactivated_by` columns introduced by
[0015-workspace-deactivation-and-deletion.md](0015-workspace-deactivation-and-deletion.md).

### New: `roles`

Fields:

- `id` uuid primary key
- `workspace_id` uuid null, references `workspaces.id`
- `scope` text not null — `workspace` | `event`
- `key` text null — stable identifier for system roles; null for custom roles in MVP
- `name` text not null
- `description` text null
- `permissions` jsonb not null default `'[]'::jsonb` — JSON array of permission keys
- `is_system` boolean not null default false
- `deleted_at` timestamptz null
- `created_at`, `updated_at` timestamptz not null

Indexes:

- unique on `(scope, key)` where `is_system = true`.
- unique on `(workspace_id, scope, lower(name))` where `is_system = false AND deleted_at IS NULL`.
- index on `(workspace_id, scope)`.
- index on `(scope, is_system)`.

Scope invariants:

- `scope = 'workspace'`, `is_system = true`: `workspace_id` null, `key` not null. System workspace roles. Seeded globally. Read-only.
- `scope = 'workspace'`, `is_system = false`: `workspace_id` not null, `key` null in MVP. Custom workspace roles. Editable inside that workspace.
- `scope = 'event'`, `is_system = true`: `workspace_id` null, `key` not null. System event roles. Seeded globally. Read-only.
- `scope = 'event'`, `is_system = false`: `workspace_id` not null, `key` null. Custom event roles. Workspace-defined role definitions reusable across events in the same workspace. Assigned to a concrete event through `event_memberships.event_id`.
- System roles (`is_system = true`) cannot be deleted, renamed, re-keyed, or re-permissioned in MVP. `deleted_at` is always null.
- Custom roles (`is_system = false`) can be created, updated, deleted, restored, and re-permissioned inside their workspace. Deletion is implemented as a soft delete: it sets `deleted_at` and never hard-deletes the row.

`permissions` field rules:

- `permissions` is a JSON array of permission keys from the application-defined permission catalog.
- Every permission key must exist in the catalog. Unknown keys are rejected.
- Permission keys must be unique within the array.
- System-role `permissions` arrays are seeded and read-only in MVP.
- Custom-role `permissions` arrays are managed via `updateRolePermissions` (replace-set semantics).
- Permission keys must be valid for the role's `scope`: workspace roles can receive workspace-scope permissions and any intentionally workspace-wide event permissions; event roles can receive event-scope permissions only and cannot receive workspace administration, member management, or role management permissions.
- A custom role may have an empty `permissions` array only when no non-removed memberships reference it.

System workspace role seed (`scope = 'workspace'`, `is_system = true`):

| key | name |
|---|---|
| owner | Owner |
| admin | Admin |
| event_creator | Event Creator |
| guestlist_manager | Guestlist Manager |
| checkin_staff | Check-in Staff |
| viewer | Viewer |

System event role seed (`scope = 'event'`, `is_system = true`):

| key | name |
|---|---|
| event_manager | Event Manager |
| guestlist_manager | Guestlist Manager |
| checkin_staff | Check-in Staff |
| viewer | Viewer |

The seed inserts the rows above with their `permissions` JSONB arrays populated (see §Permission catalog).

Seed is idempotent — keyed on `(scope, key)` where `is_system = true`. Code resolves the Owner workspace role by `(key = 'owner', scope = 'workspace', is_system = true)` and the Event Manager system event role by `(key = 'event_manager', scope = 'event', is_system = true)`, not by hardcoded UUIDs.

Visibility:

- System roles (`is_system = true`) are visible to every workspace.
- Custom roles (`is_system = false`) are only visible inside their workspace.

### Permission catalog (application constants)

Permission keys introduced by this spec:

Workspace:

- `workspace.view`
- `workspace.update`
- `workspace.manage_settings`

Members:

- `workspace.members.view`
- `workspace.members.invite`
- `workspace.members.update`
- `workspace.members.remove`

Roles:

- `workspace.roles.view`
- `workspace.roles.create`
- `workspace.roles.update`
- `workspace.roles.delete`
- `workspace.roles.restore`
- `workspace.roles.permissions.update`
- `workspace.permissions.view`

Events:

- `event.create`
- `event.view`
- `event.update`
- `event.archive`
- `event.restore`
- `event.delete`
- `event.settings.manage`
- `event.members.manage`
- `event.activity.view`

Activity:

- `activity.view`

Scope notes:

- `event.create` is checked at workspace scope because no target event exists when an event is being created.
- All other `event.*` permissions are event-scoped. For event-scoped checks the backend unions the workspace role's permissions and the applicable event membership role permissions for the target event, then checks the required permission against that union. A role that holds an operational event permission at workspace scope grants that permission across every event in the workspace (workspace-wide event permission). The same permission held only on an event membership applies to that one event.
- Role management permissions (`workspace.roles.*`) are workspace-scoped. They manage both custom workspace roles and custom event roles in the workspace.

Not introduced here: billing keys (`workspace.manage_billing`); permission-catalog editing (`workspace.permissions.manage`); file/image keys (`event.image.manage`); template/report keys (`event.templates.manage`, `event.reports.view`). `workspace.roles.delete` is introduced here and gates a non-destructive delete action (sets `roles.deleted_at`; never hard-deletes the row). It applies to both custom workspace roles and custom event roles.

`permissionCatalog` exposes each key as `{ key, label, description, category }`. Categories:

- `workspace`: `workspace.view`, `workspace.update`, `workspace.manage_settings`.
- `members`: `workspace.members.*`.
- `roles`: `workspace.roles.*`, `workspace.permissions.view`.
- `events`: `event.*`.
- `activity`: `activity.view`, `event.activity.view`.

Seeded role → permission map.

System workspace roles:

| Role key | Permissions |
|---|---|
| owner | every permission key in the catalog — all `workspace.*`, all `workspace.members.*`, all `workspace.roles.*`, `workspace.permissions.view`, all `event.*` (including `event.view`, `event.update`, `event.archive`, `event.restore`, `event.delete`, `event.settings.manage`, `event.members.manage`, `event.activity.view`, `event.create`), `activity.view` |
| admin | every key except workspace role mutations (`workspace.roles.create`, `workspace.roles.update`, `workspace.roles.delete`, `workspace.roles.restore`, `workspace.roles.permissions.update`). Admin holds `workspace.view`, `workspace.update`, `workspace.manage_settings`, all `workspace.members.*`, `workspace.roles.view`, `workspace.permissions.view`, all `event.*` (including operational event permissions across every event in the workspace), `activity.view`. Owner-target restrictions still apply on member management. |
| event_creator | `workspace.view`, `event.create` |
| guestlist_manager | `workspace.view` |
| checkin_staff | `workspace.view` |
| viewer | `workspace.view` |

System event roles:

| Role key | Permissions |
|---|---|
| event_manager | `event.view`, `event.update`, `event.archive`, `event.restore`, `event.delete`, `event.settings.manage`, `event.members.manage`, `event.activity.view` |
| guestlist_manager | `event.view`, `event.activity.view` (future guestlist/attendee permissions added by later specs) |
| checkin_staff | `event.view` (future check-in/item-issue permissions added by later specs) |
| viewer | `event.view`, `event.activity.view` |

Workspace roles that need workspace-wide operational event permissions (Owner, Admin) carry them directly. Workspace roles that do not (Event Creator, Guestlist Manager, Check-in Staff, Viewer) hold only `workspace.view` (plus `event.create` for Event Creator). Members in those roles receive event-scoped permissions through event memberships for the specific events they should access.

Custom workspace roles choose any subset of the catalog subject to the validation rules above. A custom workspace role that includes operational event permissions grants those permissions across every event in the workspace.

### New: `workspace_memberships`

Fields:

- `id` uuid primary key
- `workspace_id` uuid not null, references `workspaces.id`
- `user_id` uuid not null, references `users.id`
- `role_id` uuid not null, references `roles.id`
- `status` text not null — `active`, `removed`
- `invited_by` uuid null, references `users.id`
- `joined_at` timestamptz not null
- `removed_at` timestamptz null
- `created_at`, `updated_at` timestamptz not null

Indexes:

- partial unique on `(workspace_id, user_id)` where `status <> 'removed'`.
- index on `(workspace_id, status)`.
- index on `(user_id)`.
- index on `role_id`.

Validation:

- `role_id` must reference a role where `scope = 'workspace'` and `deleted_at` is null. If `is_system = true`, `workspace_id` is null. If `is_system = false`, `workspace_id` must match the membership's workspace. Roles with `scope = 'event'` must be rejected.
- A workspace must always have at least one membership whose `role_id` is the Owner system workspace role and whose `status = 'active'`.
- Created at invitation accept time with `status = 'active'`. No `invited` membership status.
- `removed` is reachable only from `active` and is final.
- A removed membership does not block a future invitation; accepting creates a new row.

### New: `workspace_invitations`

Fields:

- `id` uuid primary key
- `workspace_id` uuid not null, references `workspaces.id`
- `email` text not null — normalized via `normalizeEmail`
- `role_id` uuid not null, references `roles.id`
- `token_hash` varchar(24) not null
- `invited_by` uuid not null, references `users.id`
- `event_grants` jsonb not null default `'[]'::jsonb` — array of validated event grants attached at invite time; each element is `{ eventId, roleId, grantedBy, grantedAt }`. See [0008-workspace-invitation-event-grants.md](0008-workspace-invitation-event-grants.md) for invite-time validation, accept-time materialization, and read-side resolver behavior. A CHECK constraint enforces `jsonb_typeof(event_grants) = 'array'`.
- `expires_at` timestamptz not null
- `accepted_at` timestamptz null
- `accepted_by` uuid null, references `users.id`
- `revoked_at` timestamptz null
- `created_at`, `updated_at` timestamptz not null

Indexes:

- unique on `(token_hash)`.
- index on `(workspace_id, email)`.
- index on `role_id`.

Validation:

- `role_id` must reference a role where `scope = 'workspace'` and `deleted_at` is null. If `is_system = false`, `workspace_id` must match the invitation's workspace. Roles with `scope = 'event'` must be rejected.
- Active-invitation uniqueness per `(workspace_id, email)` is enforced by application logic (see §Token/Code Handling).
- `event_grants` validation (per-element event/role/permission rules) is owned by [0008-workspace-invitation-event-grants.md](0008-workspace-invitation-event-grants.md).

### New: `events`

Fields:

- `id` uuid primary key
- `workspace_id` uuid not null, references `workspaces.id`
- `name` text not null
- `description` text null
- `location` text null
- `timezone` text not null — IANA time zone identifier (used for display; absolute timestamps in `event_dates` are timezone-aware)
- `status` text not null default `'draft'` — `draft`, `active`, `archived`
- `archived_at` timestamptz null
- `deleted_at` timestamptz null
- `created_by` uuid null, references `users.id`
- `updated_by` uuid null, references `users.id`
- `created_at`, `updated_at` timestamptz not null

Indexes:

- `(workspace_id, status, deleted_at)`.
- `(workspace_id, deleted_at)`.

Validation:

- `name` 1–120 chars after trim.
- `timezone` validated against `Intl.supportedValuesOf("timeZone")`.
- `status` ∈ {`draft`, `active`, `archived`}.

### New: `event_dates`

An event date is a scheduled time window. Each row has explicit start and end timestamps so an event date can express a partial-day window (e.g. 11:00–23:00) or a multi-day stretch (e.g. a build-up that spans two calendar days).

Fields:

- `id` uuid primary key
- `workspace_id` uuid not null — denormalized; must equal the parent event's `workspace_id`
- `event_id` uuid not null, references `events.id`
- `starts_at` timestamptz not null
- `ends_at` timestamptz not null
- `name` text null
- `is_show_day` boolean not null default false
- `created_by` uuid null, references `users.id`
- `updated_by` uuid null, references `users.id`
- `created_at`, `updated_at` timestamptz not null

Indexes:

- `(event_id, starts_at, name)` for sorted listings.
- `(workspace_id, event_id)` for access checks.

Validation:

- `starts_at` required.
- `ends_at` required and strictly greater than `starts_at`.
- `name` 0–80 chars after trim.
- Event dates for the same event must not overlap. Two event dates overlap when one's `[starts_at, ends_at)` interval intersects the other's; adjacent windows that touch at exactly one instant (one's `ends_at` equals another's `starts_at`) do not overlap. Two activities in the same window should be modeled as a single event date or as adjacent non-overlapping event dates.
- `workspace_id` must equal the parent event's `workspace_id`.

No `sort_order` field in MVP. Sort by `(starts_at, name)`.

### New: `event_memberships`

An event membership grants a workspace member the permissions of one event role for one specific event.

Fields:

- `id` uuid primary key
- `workspace_id` uuid not null — denormalized; must equal the workspace membership's workspace and the event's workspace
- `event_id` uuid not null, references `events.id`
- `workspace_membership_id` uuid not null, references `workspace_memberships.id`
- `role_id` uuid not null, references `roles.id`
- `created_by` uuid null, references `users.id`
- `created_at`, `updated_at` timestamptz not null

No `deleted_at`. Revocation removes the row; activity captures history.

Indexes / unique constraints:

- unique `(workspace_membership_id, event_id, role_id)` — only one event membership per `(membership, event, role)`.
- index on `(workspace_id, event_id)`.
- index on `(workspace_membership_id)`.
- index on `role_id`.

Validation:

- `event_id` is required.
- `role_id` must reference a role where `scope = 'event'` and `deleted_at` is null. If `is_system = true`, `workspace_id` is null. If `is_system = false`, `workspace_id` must match the event's workspace. Roles with `scope = 'workspace'` must be rejected.
- `workspace_membership_id` must reference an active workspace membership (`status = 'active'`) in the same workspace.
- The referenced event must belong to the same workspace as the membership. Deleted events are rejected.
- A member can hold multiple event memberships for the same event if they reference different roles.
- There are no all-events event memberships. Workspace-wide event permissions are expressed via the workspace role's permission set, not via `event_memberships`.

### New: `activity_log`

Append-only activity log per [docs/domains/activity.md](../domains/activity.md) §Activity Log Record. Almost every foundation mutation records activity, so the shared `activity_log` table lands with this spec.

Fields:

- `id` uuid primary key
- `workspace_id` uuid not null, references `workspaces.id`
- `event_id` uuid null, references `events.id`
- `actor_type` text not null — `user` | `system`
- `actor_user_id` uuid null, references `users.id`
- `actor_label` text null
- `type` text not null
- `summary` text not null
- `target_type` text not null
- `target_id` text not null
- `metadata` jsonb not null default `'{}'::jsonb`
- `created_at` timestamptz not null

Indexes:

- `(workspace_id, created_at desc)`
- `(event_id, created_at desc)` where `event_id is not null`
- `(target_type, target_id, created_at desc)`

Rules:

- Append-only.
- Metadata never contains raw tokens, hashes, password fields, raw file URLs, or storage keys.
- Activity creation runs in the same transaction as the state change where reasonable.

## Relationships and Ownership Rules

```
workspaces 1 ─── n roles (custom workspace; scope = 'workspace', is_system = false)
                  roles (custom event; scope = 'event', is_system = false)
                  roles (system workspace; scope = 'workspace', is_system = true) — shared globally
                  roles (system event; scope = 'event', is_system = true) — shared globally
                  roles.permissions: jsonb array of permission keys
workspaces 1 ─── n workspace_memberships n ─── 1 users
                  workspace_memberships n ─── 1 roles (scope = 'workspace')
workspaces 1 ─── n workspace_invitations n ─── 1 roles (scope = 'workspace')
workspaces 1 ─── n events 1 ─── n event_dates
workspaces 1 ─── n event_memberships n ─── 1 workspace_memberships
                  event_memberships n ─── 1 events (event_id required)
                  event_memberships n ─── 1 roles (scope = 'event')
workspaces 1 ─── n activity_log
events     1 ─── n activity_log (optional event_id)
```

Ownership and integrity rules:

- Every event belongs to exactly one workspace.
- Every event date belongs to exactly one event; `event_dates.workspace_id` is denormalized and must match the parent event's workspace. Each event date is a `starts_at`/`ends_at` time window.
- Every event membership belongs to exactly one active workspace membership in the same workspace and references exactly one event in that workspace.
- Every workspace membership belongs to exactly one user and one workspace; one non-removed membership per `(workspace_id, user_id)`.
- A workspace must always have at least one membership referencing the Owner system workspace role with `status = 'active'`.
- A workspace invitation belongs to exactly one workspace and one role; the token can be redeemed only by the email it was issued for.
- A workspace membership and a workspace invitation can only reference a role where `scope = 'workspace'`. Roles with `scope = 'event'` must be rejected.
- An event membership can only reference a role where `scope = 'event'`. Roles with `scope = 'workspace'` must be rejected.
- A workspace-scoped custom role cannot be used by another workspace.
- A deleted custom role cannot be assigned to new memberships or invitations. Deletion is blocked while non-removed workspace memberships or active workspace invitations reference the role.
- Deleted events are excluded from default queries and are immutable. Archived events are excluded from default operational lists; read-only except for `restoreEvent` and `softDeleteEvent`.

## Validation Rules

Inputs are parsed by zod schemas in `@runsheet/validation`. Resolvers `.parse(input)` first.

Workspace:

- `createWorkspace`: `name` required 1–80. Slug generated server-side. Creator becomes an `active` membership referencing the Owner system workspace role. No event membership is created (the Owner workspace role's permissions already cover workspace-wide event operations).
- `updateWorkspace`: `name` optional 1–80; `slug` optional, valid pattern, globally unique.

Roles (custom-role CRUD; Owner-gated; manages both workspace and event custom roles):

- `createRole`: `workspaceId` required; `scope` required (`WORKSPACE` or `EVENT`); `name` 1–60 unique among non-deleted custom roles of this workspace and scope (case-insensitive); `description` optional ≤500; optional initial `permissionKeys`. For `scope = EVENT`, permission keys must be event-scoped; workspace administration, member management, and role management keys are rejected. System roles cannot be created through the API.
- `updateRole`: target must be a custom role (`is_system = false`) for this workspace and not deleted; `name`, `description` updatable. System roles cannot be modified.
- `deleteRole`: target must be a custom role and not deleted. For `scope = 'workspace'`: reject if any non-removed workspace membership references this role OR any active workspace invitation references this role. For `scope = 'event'`: reject if any `event_memberships` row references this role. Sets `deleted_at = now()`. Never hard-deletes the row.
- `restoreRole`: target must be a custom role and deleted; reject if a non-deleted custom role with the same case-insensitive name and same `scope` already exists in this workspace. Clears `deleted_at`.
- `updateRolePermissions`: target must be a custom role and not deleted. `permissionKeys` is the full desired set. Reject:
  - Unknown permission keys.
  - Duplicate permission keys.
  - Permission keys that are not valid for the role's `scope` (event roles cannot receive workspace/member/role management keys).
  - Empty set when the role has any non-removed memberships referencing it. Empty set is only allowed on unassigned custom roles.

The same permission-set validation applies to the initial `permissionKeys` passed to `createRole`.

Members and invitations:

- `inviteWorkspaceMember`: valid email, normalized lowercase. `roleId` must reference a role where `scope = 'workspace'` and `deleted_at` is null; if `is_system = false`, `workspace_id` must match. If the target role is the Owner system workspace role, the caller must be an Owner. `expires_at = invited_at + 14 days`. If an active invitation exists for `(workspace_id, email)`, the resolver revokes it (records `workspace.invitation_revoked` with reason `superseded_by_resend`) before creating a new invitation. Reject if the email already has a non-removed membership. The optional `eventGrants` input is validated per [0008-workspace-invitation-event-grants.md](0008-workspace-invitation-event-grants.md) and stored in `workspace_invitations.event_grants`.
- `acceptWorkspaceInvitation`: caller supplies the raw token; system hashes and looks up by `token_hash`. Reject if expired, revoked, or already accepted. Accepting user's email must equal the invitation's `email`. Creates a `workspace_memberships` row with `status = 'active'`, `joined_at = now()`; sets `accepted_at` and `accepted_by`. Any stored `event_grants` are materialized as `event_memberships` rows inside the same accept transaction per [0008-workspace-invitation-event-grants.md](0008-workspace-invitation-event-grants.md); stale grants are skipped silently.
- `revokeWorkspaceInvitation`: must not yet be accepted; sets `revoked_at = now()` (reason `manual`).
- `updateWorkspaceMemberRole`: target must be `active`; new `roleId` must reference a role where `scope = 'workspace'` and `deleted_at` is null; if `is_system = false`, `workspace_id` must match. Reject if it demotes the last active Owner. If the target's current role is the Owner system workspace role, or the new role is the Owner system workspace role, the caller must be an Owner.
- `removeWorkspaceMember`: target must be `active`. Reject if it removes the last active Owner. Owner-target rule applies. Reject if caller targets themselves. Sets `status = 'removed'`, `removed_at = now()`. Final. Existing event memberships of the removed workspace membership are cascade-removed (no separate activity entry is required for each).

Event:

- `createEvent`: `name` 1–120; `timezone` required; defaults `status = 'draft'`. Requires the workspace permission `event.create`. Does not auto-create an event membership for the creator.
- `updateEvent`: `name`, `description`, `location`, `timezone` updatable. Rejected if target event has `status = 'archived'` or `deleted_at is not null`.
- `activateEvent`: target must have `status = 'draft'` and `deleted_at is null`. Requires ≥1 event date.
- `archiveEvent`: target must be `active` and not deleted.
- `restoreEvent`: target must be `archived` and not deleted. Does not restore deleted events.
- `softDeleteEvent`: target must have `deleted_at is null`; any status allowed. Activity metadata records prior `status`. Final from product perspective.

Event dates:

- All event-date mutations require the parent event's `status` to be `draft` or `active` and the event not deleted.
- `createEventDate`: `event_id` required; `starts_at` required; `ends_at` required and strictly greater than `starts_at`; `name` optional ≤80; `is_show_day` defaults false.
- `updateEventDate`: `starts_at`, `ends_at`, `name`, `is_show_day` updatable. After update, `ends_at > starts_at` must still hold.
- `removeEventDate`: reject if the parent event is `active` and removal would leave zero dates. Draft events may end with zero dates.

Event memberships:

- `grantEventMembership`: `eventId` is required. Target workspace membership must be `active` and in the same workspace as the event. `role_id` must reference a role where `scope = 'event'` and `deleted_at` is null; if `is_system = false`, `workspace_id` must match the event's workspace. The event must belong to the same workspace and not be deleted. Reject duplicates per the unique constraint `(workspace_membership_id, event_id, role_id)`.
- `revokeEventMembership`: target event membership must exist; removes the row.

## State Transitions

Workspace membership:

- (nonexistent) → `active` on `acceptWorkspaceInvitation`.
- `active` → `removed` via `removeWorkspaceMember`. Last-owner, Owner-target, self-target rules. Final. Cascade-removes the member's event memberships.

Workspace invitation:

- (created) → `expires_at = invited_at + 14 days`.
- → `accepted_at`, `accepted_by` on accept; creates a membership and atomically materializes any stored `event_grants` as `event_memberships` rows per [0008-workspace-invitation-event-grants.md](0008-workspace-invitation-event-grants.md).
- → `revoked_at` on revoke (reason `manual`) or on re-invite (reason `superseded_by_resend`).
- Expired = `expires_at <= now()` and not accepted. Accept attempts rejected.

Role (custom only):

- (created) via `createRole` with `scope = WORKSPACE` or `scope = EVENT`.
- `deleted_at` set via `deleteRole` (rejected if assigned to non-removed memberships or active invitations/event memberships).
- `deleted_at` cleared via `restoreRole` (rejected on case-insensitive name conflict within the same workspace and scope).
- Permission set replaced via `updateRolePermissions`.
- System roles are read-only in MVP.

Event status:

- (created) → `draft`.
- `draft` → `active` via `activateEvent` (≥1 date; not deleted).
- `active` → `archived` via `archiveEvent` (not deleted).
- `archived` → `active` via `restoreEvent` (not deleted).
- `draft|active|archived` → `deleted_at = now()` via `softDeleteEvent`. Status unchanged. After delete, status and event-date mutations are rejected. Final.

Derived schedule display state (only when `status = 'active'` and the event has ≥1 event date; comparison uses absolute timestamps):

- `UPCOMING`: `min(event_dates.starts_at) > now()`.
- `CURRENT`: `min(event_dates.starts_at) <= now() <= max(event_dates.ends_at)`.
- `PAST`: `max(event_dates.ends_at) < now()`.

Draft events have no derived schedule state. Archived events present as Archived. Active events without dates cannot exist.

Event membership:

- (created) via `grantEventMembership`.
- (removed) via `revokeEventMembership` or cascade on workspace-membership removal. There is no update-role operation in MVP; change the role by revoking and granting again.

## Permission Rules

Two helpers:

- `resolveMembershipAccess(userId, workspaceId)` returns `{ membership, role, permissionKeys: Set<string> }` by joining `workspace_memberships → roles` and reading the permission keys from `roles.permissions`. Used for workspace-scoped checks and as the workspace-role half of event-scoped checks.
- `loadEventMembershipPermissions(workspaceMembershipId, eventId)` returns the union of permission keys from all `event_memberships` rows where `workspace_membership_id = membership.id` AND `event_id = eventId`. Used as the event-membership half of event-scoped checks.

Resolvers and guards call these helpers; the results are cached per request via DataLoaders keyed on `(user_id, workspace_id)` and `(membership_id, event_id)`.

Workspace-scoped action authorization:

1. Authenticate user.
2. Resolve the user's active workspace membership for the target workspace.
3. Load the workspace role's permissions via `resolveMembershipAccess`.
4. Check the required workspace permission. Deny if missing.

Event-scoped action authorization:

1. Authenticate user.
2. Resolve the user's active workspace membership for the target workspace.
3. Verify the target event belongs to that workspace.
4. Load workspace role permissions via `resolveMembershipAccess`.
5. Load event membership permissions for `(workspace_membership_id, event_id)` via `loadEventMembershipPermissions`.
6. Union the two permission sets.
7. Check the required event permission against the union. Deny if missing.

Meaning:

- Workspace role event permissions apply to every event in the workspace (workspace-wide). This is why Owner and Admin, which carry operational event permissions on the workspace role, can act on every event without needing event memberships.
- Event membership role permissions apply only to the assigned event.
- There is no event-reach permission. There is no `access_level`. There is no `event.all_access`. There is no `event.assigned_access`.

Last-owner protection: the workspace must always retain at least one membership with `role_id` = Owner system workspace role id and `status = 'active'`.

Owner-target protection: when a member-management mutation targets a member whose current role or new role is the Owner system workspace role, the caller's role must also be the Owner system workspace role.

Role-management actions are seeded only to the Owner system workspace role in MVP. As a consequence, only Owner can create or update custom roles (both workspace and event scope).

Action → permission key map for this spec:

| Action | Permission key | Scope | Source of permission | Extra checks |
|---|---|---|---|---|
| createWorkspace | (none — any authenticated user) | global | — | creator becomes Owner |
| updateWorkspace | `workspace.update` | workspace | workspace role | — |
| manageWorkspaceSettings | `workspace.manage_settings` | workspace | workspace role | — |
| listWorkspaceMembers | `workspace.members.view` | workspace | workspace role | — |
| inviteWorkspaceMember | `workspace.members.invite` | workspace | workspace role | Owner-target if inviting Owner; revoke-and-resend if active invitation exists |
| revokeWorkspaceInvitation | `workspace.members.invite` | workspace | workspace role | — |
| acceptWorkspaceInvitation | (any authenticated user) | global | — | token, expiry, email match |
| updateWorkspaceMemberRole | `workspace.members.update` | workspace | workspace role | last-owner; Owner-target |
| removeWorkspaceMember | `workspace.members.remove` | workspace | workspace role | last-owner; Owner-target; self-removal blocked; final; cascades event memberships |
| listRoles | `workspace.roles.view` | workspace | workspace role | optional `scope` filter; returns system + custom roles visible to the workspace |
| listPermissionCatalog | `workspace.permissions.view` | workspace | workspace role | — |
| createRole | `workspace.roles.create` | workspace | workspace role | Owner-only in MVP; `scope` in input determines workspace or event role |
| updateRole | `workspace.roles.update` | workspace | workspace role | custom roles only |
| deleteRole | `workspace.roles.delete` | workspace | workspace role | custom roles only; reject if assigned |
| restoreRole | `workspace.roles.restore` | workspace | workspace role | custom roles only; reject on name conflict within workspace+scope |
| updateRolePermissions | `workspace.roles.permissions.update` | workspace | workspace role | custom roles only; permission-set rules apply; event-scope roles get event-scoped keys only |
| listEvents | `event.view` | event | workspace role ∪ event memberships | filter to events where the union includes `event.view` |
| viewEvent | `event.view` | event | workspace role ∪ event memberships | — |
| createEvent | `event.create` | workspace | workspace role | workspace-scoped because no target event exists yet |
| updateEvent | `event.update` | event | workspace role ∪ event memberships | event must be draft or active and not deleted |
| activateEvent | `event.update` | event | workspace role ∪ event memberships | ≥1 event date; not deleted |
| archiveEvent | `event.archive` | event | workspace role ∪ event memberships | must be active and not deleted |
| restoreEvent | `event.restore` | event | workspace role ∪ event memberships | must be archived and not deleted |
| softDeleteEvent | `event.delete` | event | workspace role ∪ event memberships | not already deleted |
| createEventDate | `event.update` | event | workspace role ∪ event memberships | event must be draft or active and not deleted; `ends_at > starts_at` |
| updateEventDate | `event.update` | event | workspace role ∪ event memberships | same lifecycle gate; `ends_at > starts_at` |
| removeEventDate | `event.update` | event | workspace role ∪ event memberships | same lifecycle gate; not last date when event is active |
| grantEventMembership | `event.members.manage` | event | workspace role ∪ event memberships | `eventId` required; target workspace membership must be active; event not deleted; role must have `scope = 'event'` |
| revokeEventMembership | `event.members.manage` | event | workspace role ∪ event memberships | — |
| viewWorkspaceActivity | `activity.view` | workspace | workspace role | — |
| viewEventActivity | `event.activity.view` | event | workspace role ∪ event memberships | — |

For event-scoped actions, "Source of permission" is the union described in §Permission Rules: workspace role permissions plus event membership role permissions for the target event.

Guards live in `apps/api/src/core/graphql/guards.ts` (workspace permission checks) and in an event-permission helper inside the events module (combines `resolveMembershipAccess` + `loadEventMembershipPermissions`).

## Activity Log

Activity types are canonical strings from [docs/domains/activity.md](../domains/activity.md).

Workspace and membership:

- `workspace.created` — target: workspace.
- `workspace.updated` — target: workspace; metadata: changed fields.
- `workspace.member_invited` — target: workspace_invitation; metadata: invited email, role id, `expires_at`. When the invitation carries event grants, metadata also includes `event_grants: [{ event_id, role_id }]` per [0008-workspace-invitation-event-grants.md](0008-workspace-invitation-event-grants.md); omitted otherwise. Never include raw token or hash.
- `workspace.invitation_revoked` — target: workspace_invitation; metadata: reason (`manual` or `superseded_by_resend`).
- `workspace.member_joined` — target: workspace_member; metadata: invitation id, role id.
- `workspace.member_role_changed` — target: workspace_member; metadata: previous role id, new role id.
- `workspace.member_removed` — target: workspace_member.

Roles:

- `role.created` — target: role; metadata: `{ role_id, scope, is_system, workspace_id, name, initial_permission_count }`.
- `role.updated` — target: role; metadata: `{ role_id, scope, is_system, workspace_id }` plus changed fields (`name`, `description`).
- `role.permissions_changed` — target: role; metadata: `{ role_id, scope, is_system, workspace_id, added: [permission_key], removed: [permission_key], final_count: integer }`.
- `role.deleted` — target: role; metadata: `{ role_id, scope, workspace_id }`. Recorded when `deleteRole` sets `deleted_at`.
- `role.restored` — target: role; metadata: `{ role_id, scope, workspace_id }`.

Event:

- `event.created` — target: event.
- `event.updated` — target: event; metadata: changed fields.
- `event.date_created` — target: event_date; metadata: `starts_at`, `ends_at`, `name`, `is_show_day`.
- `event.date_updated` — target: event_date; metadata: changed fields.
- `event.date_removed` — target: event_date.
- `event.archived` — target: event.
- `event.restored` — target: event.
- `event.deleted` — target: event; metadata: prior `status`.
- `event.membership_granted` — target: event_membership; metadata: `workspace_membership_id`, `role_id`, `event_id`.
- `event.membership_revoked` — target: event_membership.

Event-image activity types are introduced by `0004-files-and-media.md`.

Metadata rules:

- Structured JSON only.
- Never include raw tokens, token hashes, password fields, raw file URLs, or storage keys.
- Field-change deltas use `{ field: { from, to } }` shape.
- Permission-set changes use the `{ added, removed, final_count }` shape so metadata stays small.

## Token/Code Handling for Invitations

Per [docs/ai/CONVENTIONS.md](../ai/CONVENTIONS.md) §Token and Code Conventions and [docs/ai/AGENTS.md](../ai/AGENTS.md) §Security Rules.

- The raw invitation token is an 18-byte random value encoded as exactly 24 base64url characters. Generated server-side in `inviteWorkspaceMember`.
- Stored value is `token_hash = base64url(HMAC_SHA256(TOKEN_SECRET, raw)).slice(0, 24)`. Stored in `workspace_invitations.token_hash` (`varchar(24)`) with a unique index.
- Helpers live in the workspaces module: `generateInvitationToken()`, `hashInvitationToken(raw)`.
- `TOKEN_SECRET` is loaded only in `apps/api/src/app/config.ts`.
- `expires_at = invited_at + 14 days`. Expired invitations are rejected on accept.
- Rotation: `inviteWorkspaceMember` revokes the existing active invitation for `(workspace_id, email)` (reason `superseded_by_resend`) and creates a new invitation row with a fresh raw token and hash.
- Lookup on accept: the resolver hashes the supplied raw token and looks up by `token_hash`.

Surfacing the raw token to clients:

- **Production**: backend composes the invitation email link with the raw token. Raw token is not returned to ordinary GraphQL clients. The `inviteWorkspaceMember` payload returns the new `WorkspaceInvitation` (without raw token or hash) and a boolean `emailSent`.
- **Development/test** (until email sending is wired): `EXPOSE_INVITATION_LINK_IN_PAYLOAD` (default false; ignored when `NODE_ENV === 'production'`; settable by tests) may extend the payload with a one-time `inviteLink`.
- Raw tokens, hashes, email contents, and the `inviteLink` field must never appear in logs or activity metadata.

The `workspaceInvitations` query never exposes `token_hash` or raw tokens. It exposes a derived status from `accepted_at`, `revoked_at`, `expires_at` (`PENDING`, `ACCEPTED`, `REVOKED`, `EXPIRED`).

## Bootstrap

On workspace creation:

1. Create the workspace.
2. Create a workspace membership for the creator with `status = 'active'`, referencing the Owner system workspace role (`scope = 'workspace'`, `is_system = true`, `key = 'owner'`).

No event membership is created. The Owner system workspace role carries the full set of operational event permissions (`event.view`, `event.update`, `event.archive`, `event.restore`, `event.delete`, `event.settings.manage`, `event.members.manage`, `event.activity.view`), so the creator can operate on every event in the workspace through their workspace role alone.

Invited members are assigned only a workspace role at accept time. Event memberships are granted separately when event-specific access is needed. An Admin invited later inherits workspace-wide operational event permissions through the Admin workspace role; an Event Creator, Guestlist Manager, Check-in Staff, or Viewer must be granted event memberships for the events they should access.

## File Handling

Deferred to `docs/specs/0004-files-and-media.md`. This spec does not introduce any `*_file_id` foreign-key columns.

## API / Handler Changes

Per AGENTS.md §4–§6, resolvers and routes own handlers inline. No service / use-case / facade layer.

### GraphQL schema files (new)

- `workspace.schema.graphql` — types: `Workspace`, `WorkspaceMember`, `WorkspaceInvitation`, `Role`, `Permission`; inputs: `CreateWorkspaceInput`, `UpdateWorkspaceInput`, `InviteWorkspaceMemberInput`, `CreateRoleInput`, `UpdateRoleInput`; payloads: `InviteWorkspaceMemberPayload`, `AcceptWorkspaceInvitationPayload`; enums: `WorkspaceMemberStatus`, `RoleScope`, `WorkspaceInvitationStatus`.
- `event.schema.graphql` — types: `Event`, `EventDate`, `EventMembership`; inputs: `CreateEventInput`, `UpdateEventInput`, `CreateEventDateInput`, `UpdateEventDateInput`, `GrantEventMembershipInput`, `EventMembershipFilter`; enums: `EventStatus`, `EventScheduleState`.

After editing schema files, run `pnpm codegen`.

### GraphQL operations

Queries (extend `Query`):

- `myWorkspaces: [WorkspaceMembership!]!`
- `workspace(id: ID, slug: String): Workspace`
- `workspaceMembers(workspaceId: ID!, status: [WorkspaceMemberStatus!]): [WorkspaceMember!]!`
- `workspaceInvitations(workspaceId: ID!, includeAccepted: Boolean = false, includeRevoked: Boolean = false): [WorkspaceInvitation!]!`
- `roles(workspaceId: ID!, scope: RoleScope, includeDeleted: Boolean = false): [Role!]!` — optional `scope` filter. If `scope = WORKSPACE`, returns system workspace roles + custom workspace roles for the workspace. If `scope = EVENT`, returns system event roles + custom event roles for the workspace. If omitted, returns all roles visible to the workspace.
- `permissionCatalog: [Permission!]!`
- `events(workspaceId: ID!, filter: EventListFilter): [Event!]!`
- `event(id: ID!): Event`
- `eventDates(eventId: ID!): [EventDate!]!`
- `eventMemberships(workspaceId: ID!, filter: EventMembershipFilter): [EventMembership!]!`

`EventMembershipFilter` input fields:

- `eventId: ID` — if set, return event memberships for that event only.
- `memberId: ID` — if set, return event memberships for that workspace member.

At least one of `eventId` or `memberId` should be supplied to avoid broad scans; the application may enforce this.

Mutations (extend `Mutation`):

Workspace:

- `createWorkspace(input: CreateWorkspaceInput!): Workspace!`
- `updateWorkspace(workspaceId: ID!, input: UpdateWorkspaceInput!): Workspace!`

Roles (generic — manages both workspace and event custom roles):

- `createRole(workspaceId: ID!, input: CreateRoleInput!): Role!`
- `updateRole(roleId: ID!, input: UpdateRoleInput!): Role!`
- `deleteRole(roleId: ID!): Role!`
- `restoreRole(roleId: ID!): Role!`
- `updateRolePermissions(roleId: ID!, permissionKeys: [String!]!): Role!`

These mutations operate on custom roles only (`is_system = false`). System roles cannot be created, modified, or deleted through the API. `CreateRoleInput` includes `scope: RoleScope!` (`WORKSPACE` or `EVENT`), `name`, optional `description`, optional `permissionKeys`. For `scope = EVENT`, permission keys must be event-scoped keys from the catalog; workspace administration, member management, and role management keys are rejected.

Members:

- `inviteWorkspaceMember(workspaceId: ID!, input: InviteWorkspaceMemberInput!): InviteWorkspaceMemberPayload!`
- `acceptWorkspaceInvitation(token: String!): AcceptWorkspaceInvitationPayload!`
- `revokeWorkspaceInvitation(invitationId: ID!): WorkspaceInvitation!`
- `updateWorkspaceMemberRole(memberId: ID!, roleId: ID!): WorkspaceMember!`
- `removeWorkspaceMember(memberId: ID!): WorkspaceMember!`

Event:

- `createEvent(workspaceId: ID!, input: CreateEventInput!): Event!`
- `updateEvent(eventId: ID!, input: UpdateEventInput!): Event!`
- `activateEvent(eventId: ID!): Event!`
- `archiveEvent(eventId: ID!): Event!`
- `restoreEvent(eventId: ID!): Event!`
- `softDeleteEvent(eventId: ID!): Event!`

Event dates:

- `createEventDate(eventId: ID!, input: CreateEventDateInput!): EventDate!`
- `updateEventDate(eventDateId: ID!, input: UpdateEventDateInput!): EventDate!`
- `removeEventDate(eventDateId: ID!): ID!`

Event memberships:

- `grantEventMembership(input: GrantEventMembershipInput!): EventMembership!`
- `revokeEventMembership(eventMembershipId: ID!): ID!`

There is no `updateEventMembership` in MVP. To change an event role for a member on the same event, revoke and grant a new membership.

`GrantEventMembershipInput`:

- `workspaceMembershipId: ID!`
- `roleId: ID!` — must reference a role where `scope = 'event'` and `deleted_at` is null.
- `eventId: ID!` — required.

### Type and enum notes

`Event.status: EventStatus!`

`EventDate` fields:

- `id: ID!`
- `startsAt: DateTime!`
- `endsAt: DateTime!` (must be after `startsAt`)
- `name: String`
- `isShowDay: Boolean!`

`Role` fields:

- `id: ID!`
- `scope: RoleScope!` — `WORKSPACE`, `EVENT`.
- `isSystem: Boolean!`
- `key: String` — set for system roles only.
- `name: String!`
- `description: String`
- `deletedAt: DateTime`
- `permissions: [Permission!]!` — resolved by reading the role's `permissions` JSONB array and mapping each key through the application-defined permission catalog.

`EventMembership` fields:

- `id: ID!`
- `workspace: Workspace!`
- `event: Event!` — required; every event membership applies to exactly one event.
- `workspaceMember: WorkspaceMember!`
- `role: Role!`
- `createdBy: User`
- `createdAt: DateTime!`
- `updatedAt: DateTime!`

`CreateRoleInput`:

- `scope: RoleScope!` — `WORKSPACE` or `EVENT`.
- `name: String!`
- `description: String`
- `permissionKeys: [String!]` — optional; passed to the same validation as `updateRolePermissions`.

`UpdateRoleInput`:

- `name: String`
- `description: String`

`CreateEventDateInput` / `UpdateEventDateInput`:

- `startsAt: DateTime!` (create) / `startsAt: DateTime` (update)
- `endsAt: DateTime!` (create) / `endsAt: DateTime` (update)
- `name: String`
- `isShowDay: Boolean`

`WorkspaceMember.role: Role!`. `WorkspaceInvitation.role: Role!`.

`Permission` fields: `key`, `label`, `description`, `category`.

`WorkspaceInvitation.status: WorkspaceInvitationStatus!` is derived from `accepted_at`, `revoked_at`, `expires_at`.

Enum types:

- `WorkspaceMemberStatus`: `ACTIVE`, `REMOVED`.
- `RoleScope`: `WORKSPACE`, `EVENT`.
- `WorkspaceInvitationStatus`: `PENDING`, `ACCEPTED`, `REVOKED`, `EXPIRED`.
- `EventStatus`: `DRAFT`, `ACTIVE`, `ARCHIVED`.
- `EventScheduleState` (derived, nullable for drafts): `UPCOMING`, `CURRENT`, `PAST`.

### Module structure guidance

Per AGENTS.md §4. Areas introduced:

- A `workspaces` module with slice, resolvers composer, mappers, helpers (slug, invitation token, last-owner protection, Owner-target protection, role-delete guard, role-permission-set validator with scope-aware validation, `resolveMembershipAccess`), and the workspace/role/membership/invitation queries and mutations. Role management mutations (`createRole`, `updateRole`, `deleteRole`, `restoreRole`, `updateRolePermissions`) live here and handle both workspace and event custom roles.
- An `events` module with slice, resolvers composer, mappers, helpers (schedule-state derivation, `loadEventMembershipPermissions`, an event-permission helper that unions workspace-role and event-membership permission sets), and the event/event-date/event-membership queries and mutations.
- New repositories under `apps/api/src/db/repositories/` for each new table, including `event_memberships.repo.ts`.
- Validation schemas in `@runsheet/validation` for every mutation input, including the role permission-set validator and the `ends_at > starts_at` constraint for event dates.
- The permission catalog as a constant inside the workspaces module.
- A system-role seed task or migration that inserts the seeded system workspace roles **and** the seeded system event roles with their `permissions` JSONB arrays populated idempotently.

Exact file-per-mutation layout is left to implementation; AGENTS.md conventions apply.

Registration:

- Register new resolver slices in `apps/api/src/modules/resolvers.ts`.
- Register new module route plugins in `apps/api/src/core/http/routes.ts` (empty in MVP).

GraphQL context (`apps/api/src/core/graphql/context.ts`):

- Context stores authenticated user/session only. No "active workspace".
- Authorization helpers call `resolveMembershipAccess(userId, workspaceId)` for workspace-scoped checks and combine it with `loadEventMembershipPermissions(membershipId, eventId)` for event-scoped checks; DataLoaders cache results per request.

Loaders (`apps/api/src/core/graphql/loaders/index.ts`):

- `workspaceById`, `roleById`, `permissionKeysByRoleId`, `eventById`, `eventDatesByEventId`, `workspaceMembershipByUserAndWorkspace`, `eventMembershipsByMembership`, `eventMembershipPermissions` (keyed on `(membershipId, eventId)`).

## Test Plan

Product tests are co-located under `apps/api/src/**` per AGENTS.md §13. Use `app.inject(...)` for app-backed integration tests, and use shared helpers so `TEST_DATABASE_URL` setup and skips stay centralized.

Unit (no DB):

- Slug generation: lowercase, hyphenation, transliteration, collision suffixing.
- Invitation token: round-trip hash verifies; different secret → different hash.
- Schedule-state derivation: upcoming / current / past for single-window and multi-window events; null for drafts. Boundary cases at `starts_at == now()` and `ends_at == now()`.
- Last-owner protection helper: rejects when only one active Owner-system-workspace-role membership remains.
- Owner-target protection helper: rejects non-Owner caller acting on Owner target.
- Permission-set validator:
  - Rejects unknown permission keys.
  - Rejects duplicates.
  - Allows arbitrary subsets of the catalog otherwise.
- Cross-scope role-FK guards: roles with `scope = 'event'` rejected for `workspace_memberships.role_id` and `workspace_invitations.role_id`; roles with `scope = 'workspace'` rejected for `event_memberships.role_id`.
- Event date validation: `ends_at` must be strictly greater than `starts_at`.
- Event permission union helper: returns the union of workspace-role permissions and event-membership permissions for `(membership, event)`.

Integration (DB):

- System role seed: all seeded system workspace roles and seeded system event roles exist with their `permissions` JSONB arrays populated; re-run is a no-op.
- Seeded role-permission map matches the table in §Permission catalog. Owner and Admin workspace roles include the full set of operational event permissions. Event Creator carries `workspace.view` and `event.create`. Guestlist Manager, Check-in Staff, Viewer carry only `workspace.view`. Event Manager system event role has the full operational event permission set.
- Workspace creation makes the creator an active member referencing the Owner system workspace role. No event membership is created.
- `updateWorkspace` accepts valid name and slug; rejects malformed slug.
- `roles` query returns roles filtered by workspace and optional `scope`; `includeDeleted` flag honored; custom roles do not leak across workspaces.
- `permissionCatalog` lists every permission key with key/label/description/category.
- Custom role CRUD works and records canonical activity; all role-management mutations are Owner-gated.
- System roles cannot be modified, deleted, or have their permissions changed.
- `deleteRole` rejects when non-removed memberships or active invitations reference the role, and never hard-deletes the row (it sets `deleted_at`).
- `updateRolePermissions` enforces unknown-key rejection, duplicate rejection, and empty-set rejection when assigned.
- Invite uses `roleId`; cross-workspace and deleted custom roles rejected; roles with `scope = 'event'` rejected.
- Re-invite revokes existing active invitation and creates a new one.
- Accept with valid token creates active workspace membership; second accept fails; expired/revoked/mismatched-email tokens fail. No automatic event membership is created on accept.
- Update role and remove enforce last-Owner protection.
- Admin cannot demote or remove Owner-role members.
- `removeWorkspaceMember` rejects self-targeting and cascade-removes event memberships.
- `workspaceInvitations` never exposes raw tokens or hashes.
- `createEvent` requires `timezone`. `activateEvent` requires ≥1 event date.
- Event `status` column stores `draft|active|archived`. GraphQL exposes `Event.status: EventStatus!`.
- Archive ↔ restore round-trips; delete hides from default list; no delete-restore mutation exists.
- `restoreEvent` only acts on archived non-deleted events.
- `softDeleteEvent` allowed from any non-deleted status; activity metadata records prior `status`.
- `updateEvent`, status mutations, and event-date mutations reject archived/deleted targets per the rules.
- Event date with `starts_at = 2026-05-04T11:00:00+02:00` and `ends_at = 2026-05-04T23:00:00+02:00` is created and persisted.
- Event date with `ends_at <= starts_at` is rejected on create and update.
- `removeEventDate` allows zero-date end state for draft events; rejects zero-date end state for active events.
- Sort order is `(starts_at, name)`.

Stacked-roles authorization tests:

- Owner workspace role grants operational permissions on every event in the workspace without any event memberships.
- Admin workspace role grants operational permissions on every event in the workspace without any event memberships.
- A workspace member with the `event_creator` workspace role can create events. After creating event X, they still cannot view existing events until granted an event membership for each event they should see.
- A workspace member with the Viewer workspace role (no event memberships) cannot view any event.
- A member with the Viewer workspace role plus an `event_manager` event membership for event X can manage event X but cannot see event Y.
- A member with the Viewer workspace role plus an `event_manager` event membership for event X and a `viewer` event membership for event Y can manage X and view Y.
- A member can hold multiple distinct event roles for the same event (different `role_id`), and the union of their permissions applies.
- `grantEventMembership` rejects when `eventId` is missing or null.
- `grantEventMembership` rejects when `role_id` has `scope = 'workspace'`.
- `grantEventMembership` accepts a system event role and a custom event role from the same workspace.
- `grantEventMembership` rejects when target workspace membership is not active.
- `grantEventMembership` rejects when `event_id` points to a different workspace, or to a deleted event.
- Duplicate grants rejected per the unique constraint `(workspace_membership_id, event_id, role_id)`.
- `revokeEventMembership` removes the row and records `event.membership_revoked`.

Custom event role tests (via generic role CRUD with `scope = EVENT`):

- `createRole` with `scope = EVENT` creates a custom event role with `scope = 'event'`, `is_system = false`, the workspace's `workspace_id`, and the supplied permissions.
- `createRole` with `scope = EVENT` rejects permission keys that are not event-scoped (e.g. workspace/member/role management keys).
- `createRole` with `scope = EVENT` enforces case-insensitive name uniqueness per workspace and scope among non-deleted custom roles.
- `updateRole` on an event-scope custom role updates `name` and `description`; system event roles are rejected.
- `deleteRole` on an event-scope custom role rejects when `event_memberships` still references the role; otherwise sets `deleted_at` (no hard delete).
- `restoreRole` on an event-scope custom role clears `deleted_at`; rejects on case-insensitive name conflict within the same workspace and scope.
- `updateRolePermissions` on an event-scope custom role enforces unknown-key rejection, duplicate rejection, and event-scoped-only validation.
- Custom event roles from one workspace can be assigned to event memberships for any event in that workspace.
- Authorization for all role management mutations uses `workspace.roles.*` permissions (workspace-scoped check).

Activity:

- Each mutation writes an activity row with the canonical type, correct target, and metadata that contains no tokens, hashes, or file URLs.
- `event.deleted` metadata records prior `status`.
- `event.date_created` metadata includes `starts_at`, `ends_at`, `name`, `is_show_day`.
- `event.membership_granted` metadata includes `workspace_membership_id`, `role_id`, `event_id`.
- Role CRUD writes `role.created`, `role.updated`, `role.permissions_changed`, `role.deleted`, `role.restored` with `scope` in metadata.

Manual verification:

- `pnpm dev:api` boots.
- `pnpm db:generate` produces a migration; `pnpm db:migrate` applies cleanly.
- `pnpm codegen` succeeds; `pnpm typecheck` passes.
- In the dashboard, run the mutations and verify GraphQL responses match the schema.

## Rollout / Migration Notes

- Generate one Drizzle migration covering all new tables.
- Add a seed migration (or repeatable seed task) that inserts the seeded system workspace roles **and** the seeded system event roles with their `permissions` JSONB arrays populated idempotently, keyed on `(scope, key)` where `is_system = true`.
- `workspace_id` denormalization columns are populated on insert from the parent record. No backfill.
- No changes to the `users` table. No file-related columns.
- No backwards-compatibility shims.

Linear breakdown suggestion (single spec; implementation may be split):

- DB schema for workspaces, roles (with two scopes + `is_system` and `permissions` JSONB), workspace memberships, workspace invitations, events, event dates (`starts_at`/`ends_at`), event memberships (`event_id` required), activity log.
- System workspace role + system event role + permission seed.
- Workspace CRUD and creator-becomes-Owner bootstrap.
- Custom role CRUD (gated by `workspace.roles.*`), including permission-set updates, scope-specific validation, and delete/restore (delete is a soft delete via `deleted_at`).
- `resolveMembershipAccess` helper and workspace permission guards.
- `loadEventMembershipPermissions` helper and the event-permission union check.
- Invitation flow (invite, revoke-and-resend, accept).
- Member management (role change, remove, last-owner, Owner-target, self-removal block, cascade event memberships).
- Event CRUD and `status` transitions, delete-as-final semantics.
- Event dates with time-window validation and per-status deletion rules.
- Event memberships (grant, revoke) with required `event_id`.
- Activity logging for each mutation.
- Authorization tests across system roles, custom roles, and event-membership combinations.

## Open Questions

None blocking.

## Deferred

Intentionally missing from this spec; addressed elsewhere or scoped for later:

- Files and media references — deferred to `docs/specs/0004-files-and-media.md`.
- Generic workspace `status` enum and billing/subscription state —
  future. The deactivation-only lifecycle primitive
  (`workspaces.deactivated_at` and `workspaces.deactivated_by`)
  is owned by
  [0015-workspace-deactivation-and-deletion.md](0015-workspace-deactivation-and-deletion.md)
  and does not introduce `workspaces.status`.
- Administrative delete restore for events — future.
- ~~"Leave workspace" self-removal mutation — future.~~ Resolved:
  implemented by [0014-member-self-leave-and-ownership-transfer.md](0014-member-self-leave-and-ownership-transfer.md).
- Auto-assigning an event membership for the creator of an event — future product decision.
- Advanced role features:
  - Multiple workspace roles per workspace membership.
  - Role cloning, role templates.
  - Permission-category UI customization.
- Editable permission catalog (`workspace.permissions.manage`) — future.
- `updateEventMembership` (change role in place) — not in MVP; revoke and grant instead.
