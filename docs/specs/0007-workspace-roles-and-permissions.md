# Workspace Roles and Permissions

## Status

shipped

## Audit notes (2026-05-21)

- Final status: `shipped`.
- Evidence: SDL read fields (`Role.assignedMemberCount`,
  `assignedMembers`, `assignedEventMemberships`, `assignedInvitations`)
  in `apps/api/schema/workspace.schema.graphql`; backend module under
  [apps/api/src/modules/workspaces/roles/](../../apps/api/src/modules/workspaces/roles)
  with `fields,assignability,guards,patches,permissions,names,mapper,activity`
  and tests `resolvers.integration.test.ts`,
  `custom-event-roles.integration.test.ts`, `assignability.test.ts`,
  `guards.test.ts`, `permissions.test.ts`; queries
  `apps/api/src/modules/workspaces/queries/{roles,role,permission-catalog}.ts`
  and mutations `{create-role,update-role,update-role-permissions,delete-role,restore-role}.ts`;
  dashboard roles surface under
  `apps/dashboard/src/modules/workspaces/roles/` with drawer + tabs
  + permission editor + create/duplicate/delete actions;
  path-based drawer route at
  `apps/dashboard/src/routes/_app/$workspaceSlug/settings/roles/...`.
- Remaining gaps: none material; system-role editing, hard delete,
  and catalog editing remain explicit non-goals.

## Context

Spec [0001-core-foundation.md](0001-core-foundation.md) introduced the generic `roles` table (with `scope` ∈ {`workspace`, `event`} and the `is_system` flag), the seeded system workspace roles and system event roles, the `roles.permissions` JSONB array sourced from the application-defined permission catalog, the role-management mutations (`createRole`, `updateRole`, `deleteRole`, `restoreRole`, `updateRolePermissions`), the `permissionCatalog` query, the `roles` query, the `workspace.roles.*` and `workspace.permissions.view` permission keys, the role-deletion soft-delete semantics, scope-aware permission-key validation, and the canonical `role.*` activity types.

This spec completes the roles & permissions product surface backed by those foundations. It covers the roles list page (`/:workspaceSlug/settings/roles`), the role detail drawer with three tabs (Overview, Permissions, Assigned users), a Duplicate role action that creates a custom role pre-filled with the source role's permission set, the create-role flow, the edit-role flow, the permission-set editor, the soft-delete and restore flows, and the assigned-users browsing surface. It does not introduce new mutations, new persisted permission classifications, or new role categories.

Affected personas: Owner (full mutation access in MVP, per [0001-core-foundation.md §Permission Rules](0001-core-foundation.md)); Admin (read-only — `workspace.roles.view` + `workspace.permissions.view`); Event Creator, Guestlist Manager, Check-in Staff, Viewer (no access — they do not hold `workspace.roles.view`). External partner contacts must not reach this surface — portal access is order-scoped only ([workspaces.md §Portal Boundary](../domains/workspaces.md)).

The design references live under [docs/designs/roles-permissions/](../designs/roles-permissions/). Several elements visible in the design are out of MVP and are intentionally not specified here (see [Non-Goals / Out of Scope](#non-goals--out-of-scope)).

### Workspace admin surface — route map

The workspace admin product surface is split across three approved specs. Each spec owns one route group:

| Route | Owner spec | Purpose |
|---|---|---|
| `/:workspaceSlug/settings` | [0005-workspace-settings.md](0005-workspace-settings.md) | Workspace identity (name, slug, logo), Time & region placeholder, Danger zone placeholder |
| `/:workspaceSlug/members`, `/:workspaceSlug/members/:workspaceMembershipId` (+ nested `/activity`), `/:workspaceSlug/members/invitations/:invitationId` (+ nested `/activity`) | [0006-workspace-members-and-invitations.md](0006-workspace-members-and-invitations.md) | Member list, member detail drawer, invitations, event-membership grant/revoke |
| `/:workspaceSlug/settings/roles`, `/:workspaceSlug/settings/roles/new`, `/:workspaceSlug/settings/roles/:roleId` (+ nested `/permissions`, `/assigned-users`), `/:workspaceSlug/settings/roles/:roleId/duplicate` | this spec (0007) | System and custom roles, permission editor, assigned users |

This spec's roles surface lives under the `/:workspaceSlug/settings` layout owned by 0005. Members live separately at the workspace top level under `/:workspaceSlug/members`, not under `/settings`.

## Goals

- Render a roles & permissions list page at `/:workspaceSlug/settings/roles` with two scope tabs (Workspace roles, Event roles) and two groupings per tab (System, Custom).
- Render a role detail drawer driven by a path-based child route (`/:workspaceSlug/settings/roles/:roleId`), with three tabs (Overview, Permissions, Assigned users) wired as nested child routes.
- Let a member with `workspace.roles.view` browse roles and view per-role details.
- Let a member with `workspace.roles.create` create a custom role in either scope.
- Let a member with `workspace.roles.create` duplicate any visible role into a new custom role with the source's permission set copied.
- Let a member with `workspace.roles.update` edit a custom role's name and description.
- Let a member with `workspace.roles.permissions.update` edit a custom role's permission set with replace-set semantics.
- Let a member with `workspace.roles.delete` soft-delete an unassigned custom role.
- Let a member with `workspace.roles.restore` restore a soft-deleted custom role.
- Let a member with `workspace.members.update` (workspace-scope roles) or `event.members.manage` (event-scope roles) assign a user to a role from inside the role detail, by deferring to the existing membership mutations.
- Record canonical `role.*` activity log entries for every mutation.
- Provide locale strings under a new `roles.*` namespace in `@runsheet/i18n`.

## Non-Goals / Out of Scope

The following appear in the role designs but are out of scope for this MVP slice.

- **Editing system roles (name, description, or permissions).** [users-roles-and-permissions.md §Workspace Role](../domains/users-roles-and-permissions.md) and [0001-core-foundation.md §Decisions Applied](0001-core-foundation.md) make system roles immutable in MVP.
- **Hard delete of any role.** [CONVENTIONS.md §Deletion Conventions](../ai/CONVENTIONS.md) and [0001-core-foundation.md §Non-Goals](0001-core-foundation.md): `workspace.roles.delete` sets `roles.deleted_at`; no hard delete.
- **Editing the permission catalog itself.** [users-roles-and-permissions.md §Open Questions](../domains/users-roles-and-permissions.md): `workspace.permissions.manage` is future-only.
- **"Approval workflow" and "Sensitive" permission filter chips.** No grounding in [users-roles-and-permissions.md](../domains/users-roles-and-permissions.md) or [0001-core-foundation.md §Permission catalog](0001-core-foundation.md). There is no classification field on permission keys today; only the existing `category` (workspace, members, roles, events, activity) is exposed via `Permission.category`. The Permissions tab exposes `All`, `Enabled`, `Disabled` filter chips only.
- **"Last updated by" attribution on a role.** The `roles` table in [0001-core-foundation.md §roles](0001-core-foundation.md) has no `updated_by` column. Adding one is a domain change. The role detail omits the "by {actor}" attribution; only `updated_at` is shown. See [Open Questions](#open-questions).
- **"Built-in role · Cannot be deleted" status string under a custom-role mockup.** This is a design artifact. Custom roles are deletable (soft-delete) via `workspace.roles.delete`.
- **Guestlist-scoped role narrowing.** Future ([users-roles-and-permissions.md §Open Questions](../domains/users-roles-and-permissions.md)).
- **Hardcoded "X of 65" denominators from the design.** The catalog size depends on the live application catalog; the denominator is computed at read time.
- **Saving a custom role with an empty permission set while it has assigned memberships.** Rejected per [0001-core-foundation.md §Validation Rules](0001-core-foundation.md).
- **Promoting Admin to manage roles in MVP.** [0001-core-foundation.md §Decisions Applied](0001-core-foundation.md): role-management mutations are Owner-only in MVP.
- **Duplicating a deleted role.** Rejected; the user must restore first, then duplicate.
- **Re-keying or renaming system roles.**
- **Workspace switcher, workspace settings, members management.** Owned by [0002-dashboard-shell-and-workspace-navigation.md](0002-dashboard-shell-and-workspace-navigation.md), [0005-workspace-settings.md](0005-workspace-settings.md), and [0006-workspace-members-and-invitations.md](0006-workspace-members-and-invitations.md).

## Product Docs Consulted

- [docs/README.md](../README.md)
- [docs/product/vision.md](../product/vision.md)
- [docs/product/mvp.md](../product/mvp.md) §Roles, Permissions, and Event Memberships
- [docs/product/glossary.md](../product/glossary.md) — workspace role, system event role, custom event role, permission, event member, portal access
- [docs/product/core-flows.md](../product/core-flows.md) §Cross-Flow Rules §Permission Enforcement

## Domain Docs Consulted

- [docs/domains/workspaces.md](../domains/workspaces.md) §Workspace Role, §Permissions, §Default Roles, §Role Permissions, §Activity History, §Security Rules
- [docs/domains/users-roles-and-permissions.md](../domains/users-roles-and-permissions.md) §Workspace Role, §System Event Role, §Custom Event Role, §Permission, §Authorization Rules, §Default Workspace Roles, §Suggested Permission Groups, §Role Record, §Role Permissions, §Open Questions
- [docs/domains/events.md](../domains/events.md) §System Event Role, §Event Member, §Managing Event Memberships
- [docs/domains/activity.md](../domains/activity.md) §Workspace Activity (role activity types), §Security Rules
- [docs/ai/CONVENTIONS.md](../ai/CONVENTIONS.md) §Permission Naming, §Deletion Conventions, §Activity Conventions, §MVP Versus Future
- [docs/dev/operating-manual.md](../dev/operating-manual.md) §4, §5, §9, §10

## Decisions Applied

- **Reuse 0001's role data model and mutations.** This spec does not redefine the `roles` table, `roles.permissions` JSONB structure, system role seeds, or any of the role-management mutations.
- **Roles route at `/:workspaceSlug/settings/roles`.** Roles & permissions sits inside the workspace settings area rather than at top level. This keeps administrative surfaces co-located.
- **Drawer pattern: child-route overlay.** Mirrors [0006-workspace-members-and-invitations.md](0006-workspace-members-and-invitations.md): the role detail is a drawer mounted as a TanStack Router child of the roles list page at `/:workspaceSlug/settings/roles/:roleId`. The list stays mounted while the child renders the drawer, preserving scroll and filters. Tabs are themselves nested child routes (`/permissions`, `/assigned-users`); the bare `/:roleId` path renders the default Overview tab. Create and Duplicate live at sibling child routes (`/:workspaceSlug/settings/roles/new` and `/:workspaceSlug/settings/roles/:sourceId/duplicate`).
- **System roles are immutable in MVP.** The detail drawer for a system role disables every editable control. Only Duplicate role is actionable.
- **Custom role mutations are Owner-only in MVP** (per [0001-core-foundation.md §Decisions Applied](0001-core-foundation.md)). Admin gets read-only access through `workspace.roles.view` + `workspace.permissions.view`.
- **Replace-set semantics for `updateRolePermissions`.** A save submits the full desired permission set; the backend computes the diff for activity metadata (`{ added, removed, final_count }` per [0001-core-foundation.md §Activity Log](0001-core-foundation.md)).
- **Soft delete only.** `deleteRole` sets `roles.deleted_at`; never hard-deletes the row. Deleted custom roles are excluded from assignment pickers but remain visible in role lists when `includeDeleted = true`.
- **Delete is rejected while assigned.** Per [0001-core-foundation.md §Validation Rules](0001-core-foundation.md): `deleteRole` rejects when any non-removed workspace membership references the role (scope=workspace), any active workspace invitation references the role (scope=workspace), or any event_memberships row references the role (scope=event). The UI surfaces the rejection with counts and offers to open the Assigned users tab.
- **Duplicate role is `createRole` with copied permissions.** No new mutation. The dashboard reads the source role's `permissions`, opens the Create role form pre-filled, and the user submits via `createRole(workspaceId, { scope, name, description, permissionKeys })`. The source role's scope is locked in the form.
- **Duplicating a deleted role is rejected.** The user must `restoreRole` first; the drawer surfaces this rule rather than silently un-deleting.
- **Scope is locked after creation.** A role's scope cannot change; this is implicit since `updateRole` does not accept `scope` ([0001-core-foundation.md §API or Handler Changes](0001-core-foundation.md)).
- **Permission keys are scope-validated.** Workspace-scope custom roles can carry any catalog key subject to validation. Event-scope custom roles can carry event-scoped keys only; workspace administration, member management, and role management keys are rejected ([0001-core-foundation.md §Validation Rules](0001-core-foundation.md)).
- **"Built-in role" UI label maps to `is_system = true`.** UI copy uses "Built-in" or "System" interchangeably; the data model uses `is_system`.
- **Last-owner protection lives at the membership layer, not the role layer.** Role mutations cannot remove last-Owner status because the Owner system workspace role is `is_system = true` and immutable. The protection guard is documented in [0006-workspace-members-and-invitations.md](0006-workspace-members-and-invitations.md).
- **Permission category list is fixed by 0001.** The Permissions tab groups by the categories already defined: `workspace`, `members`, `roles`, `events`, `activity` ([0001-core-foundation.md §Permission catalog](0001-core-foundation.md)). Domain specs may extend the catalog with new keys and categories (per [0001-core-foundation.md](0001-core-foundation.md): future keys for attendees, items, orders, partners, etc.).
- **Activity types use canonical strings.** Per [activity.md §Workspace Activity](../domains/activity.md) and [0001-core-foundation.md §Activity Log](0001-core-foundation.md). Role activity types include `scope` in metadata.
- **All copy lives in `@runsheet/i18n` under a new `roles.*` namespace.**

## Data Model Changes

None. This spec does not add tables, columns, indexes, or constraints. All required state is already on `roles` (with `scope`, `is_system`, `workspace_id`, `key`, `name`, `description`, `permissions`, `deleted_at`) and the existing membership tables per 0001.

## API or Handler Changes

This spec introduces **no new mutations**, **no new database tables**, and **no new migrations**. The only API surface added is **read-only SDL fields** listed under [New GraphQL read fields](#new-graphql-read-fields) below.

The dashboard consumes existing API from [0001-core-foundation.md §API or Handler Changes](0001-core-foundation.md):

- `Query.roles(workspaceId, scope, includeDeleted): [Role!]!`
- `Query.permissionCatalog: [Permission!]!`
- `Mutation.createRole(workspaceId, input: CreateRoleInput!): Role!` — `CreateRoleInput` includes `scope: RoleScope!`, `name`, optional `description`, optional `permissionKeys`.
- `Mutation.updateRole(roleId, input: UpdateRoleInput!): Role!` — `UpdateRoleInput` includes `name`, `description`.
- `Mutation.deleteRole(roleId): Role!`
- `Mutation.restoreRole(roleId): Role!`
- `Mutation.updateRolePermissions(roleId, permissionKeys: [String!]!): Role!`
- `Mutation.updateWorkspaceMemberRole(memberId, roleId): WorkspaceMember!` — used by Assign user from a workspace-scope role.
- `Mutation.grantEventMembership(input: GrantEventMembershipInput!): EventMembership!` — used by Assign user from an event-scope role.

### New GraphQL read fields

The following are net-new SDL read fields under the existing `Role` type. All are **read-only**: no new mutations, no new tables, no new columns, no migrations:

- `Role.assignedMemberCount: Int!` — total assignment count. For workspace-scope roles, this is the count of non-removed `workspace_memberships` referencing the role plus the count of active (`accepted_at IS NULL AND revoked_at IS NULL AND expires_at > now()`) `workspace_invitations` referencing the role. For event-scope roles, this is the count of `event_memberships` rows referencing the role. Backed by DataLoader-batched count queries.
- `Role.assignedMembers(after: String, first: Int): WorkspaceMemberConnection!` — non-empty only for workspace-scope roles. Paginated.
- `Role.assignedEventMemberships(after: String, first: Int): EventMembershipConnection!` — non-empty only for event-scope roles. Paginated.
- `Role.assignedInvitations(after: String, first: Int): WorkspaceInvitationConnection!` — open pending invitations for workspace-scope roles. Empty for event-scope roles (event memberships are not invitation-bound).

A DataLoader batches `assignedMemberCount` per role id. Repository batch helpers back the loader: `workspaceMembershipsRepo.countByRoleIds(ids)`, `workspaceInvitationsRepo.countOpenByRoleIds(ids)`, `eventMembershipsRepo.countByRoleIds(ids)` per [operating-manual.md §4 and §5](../dev/operating-manual.md).

### Dashboard GraphQL documents (handwritten gql.tada)

Under `apps/dashboard/src/graphql/`:

- `fragments/role-row.ts`, `fragments/role-detail.ts`, `fragments/permission.ts`.
- `queries/roles.ts`, `queries/role.ts` (detail with assigned counts), `queries/permission-catalog.ts`, `queries/role-assigned-members.ts`, `queries/role-assigned-event-memberships.ts`.
- `mutations/create-role.ts`, `mutations/update-role.ts`, `mutations/update-role-permissions.ts`, `mutations/delete-role.ts`, `mutations/restore-role.ts`.

Hooks live under `apps/dashboard/src/modules/workspaces/roles/api/`. Components import hooks only.

## Permissions

Backend authorization is mandatory. Frontend permission checks are convenience only. Workspace isolation is enforced server-side: every read and mutation derives `workspaceId` from a verified membership context. Permission checks fail closed.

### Action → permission keys

All keys exist in [0001-core-foundation.md §Permission catalog](0001-core-foundation.md). All role-management actions are workspace-scoped, even when managing custom event-scope roles.

| Action | Permission key | Scope | Extra protections |
|---|---|---|---|
| View roles list | `workspace.roles.view` | workspace | — |
| View permission catalog | `workspace.permissions.view` | workspace | — |
| View role detail | `workspace.roles.view` | workspace | — |
| View role assigned users | `workspace.roles.view` | workspace | — |
| Create role | `workspace.roles.create` | workspace | input `scope` ∈ {`workspace`, `event`}; permission keys validated by scope |
| Duplicate role | `workspace.roles.create` | workspace | source role must not be deleted; produces a custom role in the source's scope |
| Update role | `workspace.roles.update` | workspace | target must be custom (`is_system = false`) and not deleted |
| Update role permissions | `workspace.roles.permissions.update` | workspace | target must be custom and not deleted; replace-set semantics; key validation by scope; non-empty if any non-removed memberships reference the role |
| Delete role | `workspace.roles.delete` | workspace | target must be custom; reject if assigned; sets `deleted_at` (soft delete) |
| Restore role | `workspace.roles.restore` | workspace | target must be soft-deleted; reject on case-insensitive name conflict with non-deleted role in same `(workspace_id, scope)` |
| Assign user to workspace-scope role | `workspace.members.update` | workspace | hands off to `updateWorkspaceMemberRole`; Owner-target protection applies if the role is the Owner system workspace role |
| Assign user to event-scope role | `event.members.manage` | event (workspace ∪ event memberships) | hands off to `grantEventMembership`; requires target event id |

### Last-owner / Owner-system-role protection

- Role mutations cannot violate last-owner protection because the Owner system workspace role is immutable (`is_system = true`). `deleteRole`, `updateRole`, `restoreRole`, and `updateRolePermissions` reject when the target has `is_system = true`.
- System roles cannot be re-keyed, renamed, deleted, or re-permissioned in MVP.
- Member-side last-owner protection is enforced by [0006-workspace-members-and-invitations.md](0006-workspace-members-and-invitations.md) and [0001-core-foundation.md](0001-core-foundation.md) at the membership-mutation layer; this spec does not need its own guard.

### Self-lockout prevention

- `workspace.roles.*` is seeded only on the Owner system workspace role in MVP ([0001-core-foundation.md §Permission catalog](0001-core-foundation.md)). Custom roles cannot regrant role-management permissions to non-Owner roles unless an Owner explicitly creates one and assigns it — which is allowed since Owners hold every key. The mitigating control is Owner-only access to role mutations.
- Custom event-role permission validation rejects workspace administration, member management, and role-management keys on event-scope roles. This prevents accidentally granting role-management capabilities through an event membership ([0001-core-foundation.md §Validation Rules](0001-core-foundation.md)).
- Role mutations cannot lock the caller out of the workspace because Owner-only constraints + immutable system roles ensure the caller's own access is preserved.

### Frontend permission-aware UI (convenience only)

- Hide the "Roles & permissions" navigation entry without `workspace.roles.view`.
- Hide "Create role" and the per-role "Duplicate role" buttons without `workspace.roles.create`.
- Disable Overview tab name/description edits without `workspace.roles.update`.
- Disable Permissions tab toggles without `workspace.roles.permissions.update`.
- Hide the per-role kebab "Delete role" entry without `workspace.roles.delete`.
- Hide "Restore role" without `workspace.roles.restore`.
- Disable every mutation control inside a system role detail regardless of permission state.
- Disable Assign user controls without the relevant membership-mutation permission for the role's scope.

### Privilege escalation risks

- Toggling permission keys onto a custom role that the actor's own role does not hold is technically possible: role mutations are Owner-only in MVP, and Owners hold every catalog key, so there is no actor-exceeds-self scenario in practice. The implementation does NOT add a "cannot exceed caller's permission set" guard. If product later relaxes Owner-only role mutations to Admin or beyond, this rule may need to be added. See [Open Questions](#open-questions).
- Cross-tenant queries: `roles(workspaceId, …)` and the new `assignedMembers` / `assignedEventMemberships` / `assignedInvitations` fields are scoped through verified workspace membership. The slug is a routing convenience.

### Activity metadata

All role activity entries include `scope` in metadata so feeds can distinguish workspace from event role activity ([activity.md §Workspace Activity](../domains/activity.md)).

## Activity Log

Per [activity.md §Workspace Activity](../domains/activity.md) and [0001-core-foundation.md §Activity Log](0001-core-foundation.md):

- `role.created` — target: `role`. Metadata: `{ role_id, scope, is_system: false, workspace_id, name, initial_permission_count }`. Recorded for both create and duplicate (duplicate is just a create).
- `role.updated` — target: `role`. Metadata: `{ role_id, scope, is_system: false, workspace_id }` plus `{ field: { from, to } }` entries for `name` and `description` per the canonical field-change shape.
- `role.permissions_changed` — target: `role`. Metadata: `{ role_id, scope, is_system: false, workspace_id, added: [permission_key, …], removed: [permission_key, …], final_count: <int> }`. Do NOT include the full final permission list.
- `role.deleted` — target: `role`. Metadata: `{ role_id, scope, workspace_id }`. Recorded when `deleteRole` sets `deleted_at`.
- `role.restored` — target: `role`. Metadata: `{ role_id, scope, workspace_id }`.

Metadata constraints ([activity.md §Security Rules](../domains/activity.md), [CONVENTIONS.md §Activity Conventions](../ai/CONVENTIONS.md)):

- Never include raw tokens, token hashes, passwords, secrets, raw URLs, storage keys, cookies, or authorization headers.
- Activity creation runs in the same transaction as the state change ([operating-manual.md §4](../dev/operating-manual.md)).

Assign user from a role detail records membership activity from the relevant mutation:

- Workspace-scope role assign: `workspace.member_role_changed` ([activity.md §Workspace Activity](../domains/activity.md)).
- Event-scope role assign: `event.membership_granted` ([activity.md §Event Activity](../domains/activity.md)).

These are owned by [0006-workspace-members-and-invitations.md](0006-workspace-members-and-invitations.md); 0007 does not emit them directly.

## File Handling, If Relevant

Not applicable. This spec does not handle files.

## Token/Code Handling, If Relevant

Not applicable. This spec does not handle tokens or codes.

## Validation Rules

Reuse 0001's validation. The dashboard mirrors the rules client-side via `@runsheet/validation`; the backend remains authoritative.

### Create role

- `scope`: required, ∈ {`workspace`, `event`}.
- `name`: required, 1–60 characters after trim, unique case-insensitive within `(workspace_id, scope)` among non-deleted custom roles ([0001-core-foundation.md §roles](0001-core-foundation.md)).
- `description`: optional, ≤500 characters.
- `permissionKeys`: optional. Each key must exist in the catalog; duplicates rejected; scope-aware validation rejects event-scoped role with workspace administration / member management / role management keys; empty initial set is allowed (the role has no assignments at create time).

### Update role

- `name`: optional. Same uniqueness and length rules as create.
- `description`: optional. Same length rule.
- Target must be a custom role (`is_system = false`) and not deleted. System roles reject all mutation.

### Update role permissions

- `permissionKeys` is the full desired set (replace-set semantics).
- Reject unknown keys, duplicates, and keys with the wrong scope for the role.
- Reject an empty set when the role has any non-removed memberships or active invitations referencing it ([0001-core-foundation.md §Validation Rules](0001-core-foundation.md)).
- Target must be a custom role and not deleted.

### Delete role

- Target must be a custom role and not deleted.
- For `scope = 'workspace'`: reject if any non-removed `workspace_memberships` references the role OR any open (`accepted_at IS NULL AND revoked_at IS NULL`) `workspace_invitations` references the role.
- For `scope = 'event'`: reject if any `event_memberships` row references the role.
- Sets `deleted_at = now()`. Never hard-deletes the row.
- The UI rejection message includes the assignment count and a link to the Assigned users tab.

### Restore role

- Target must be a custom role with `deleted_at IS NOT NULL`.
- Reject if a non-deleted custom role with the same case-insensitive name exists in the same `(workspace_id, scope)`.
- Clears `deleted_at`.

### Duplicate role

- Source role must exist and be visible to the workspace (system role globally, custom role workspace-scoped).
- Source role must not be deleted. Duplicating a deleted role is rejected with copy directing the user to restore first.
- The duplicate's `scope` matches the source's `scope` and is locked in the create form.
- The duplicate's `name` defaults to "{source.name} (copy)" with collision-avoiding suffixing; the user can edit before submit.
- The duplicate's `description` defaults to the source's `description`.
- The duplicate's `permissionKeys` defaults to the source's current set.
- The mutation is `createRole(workspaceId, { scope, name, description, permissionKeys })`.

### Assign user to role from role detail

- For workspace-scope roles: collect a workspace member id, call `updateWorkspaceMemberRole(memberId, roleId)`. Backend enforces Owner-target protection and last-owner protection per 0006.
- For event-scope roles: collect a workspace member id AND an event id, call `grantEventMembership({ workspaceMembershipId, roleId, eventId })`. Backend enforces event ownership, role scope, and uniqueness per 0006.

### Permission catalog rendering rules

- Group by `Permission.category` ([0001-core-foundation.md §Permission catalog](0001-core-foundation.md)). Default category order: `workspace`, `members`, `roles`, `events`, `activity`. Additional categories introduced by future specs are appended in catalog order.
- Within a category, render permissions in catalog order as returned by `permissionCatalog`. Catalog order is canonical; do not sort client-side.
- Filter chip "All" shows every permission; "Enabled" shows only the role's selected keys; "Disabled" shows only the unselected keys.
- The Permissions tab does NOT expose "Approval workflow" or "Sensitive" chips. The catalog has no such classification.

### Permission count rendering rules

- "N of M permissions" denominator M is computed at read time from the live `permissionCatalog`; the design's "65" is illustrative only.
- For event-scope roles, M counts only the event-scoped keys (keys eligible for that scope). For workspace-scope roles, M counts every catalog key.

## State Transitions

Reuse 0001's role lifecycle ([0001-core-foundation.md §State Transitions](0001-core-foundation.md)):

- `(none) → active custom role` via `createRole` (with `scope = 'workspace'` or `scope = 'event'`).
- Active custom role `→ deleted_at = now()` via `deleteRole` (rejected when assigned).
- Deleted custom role `→ active` via `restoreRole` (rejected on name conflict).
- Custom role permissions: replace-set update via `updateRolePermissions`.
- System roles: read-only in MVP. No transitions.

This spec does not introduce new states or transitions.

## UI Notes

### Route

- `/:workspaceSlug/settings/roles` — roles list page. Requires `workspace.roles.view`.
- `/:workspaceSlug/settings/roles/:roleId` — opens the role detail drawer. The index render is the Overview tab (default).
- `/:workspaceSlug/settings/roles/:roleId/permissions` — opens the drawer directly on the Permissions tab.
- `/:workspaceSlug/settings/roles/:roleId/assigned-users` — opens the drawer directly on the Assigned users tab.
- Tab segments are kebab-case and mirror the casing used in [0006-workspace-members-and-invitations.md](0006-workspace-members-and-invitations.md).
- `/:workspaceSlug/settings/roles/new` (with `?scope=workspace` or `?scope=event` query parameter) — opens the drawer in Create mode with the given scope pre-selected.
- `/:workspaceSlug/settings/roles/:sourceId/duplicate` — opens the drawer in Create mode pre-filled from the source role.

The drawer pattern mirrors [0006-workspace-members-and-invitations.md](0006-workspace-members-and-invitations.md) for consistency.

### Design References

- [docs/designs/design-system.md](../designs/design-system.md)
- [docs/designs/roles-permissions/roles-permissions.list](../designs/roles-permissions/roles-permissions.list) — roles list page (file is a PNG without a `.png` extension; treat as the list-view design)
- [docs/designs/roles-permissions/roles-permissions.system.detail.png](../designs/roles-permissions/roles-permissions.system.detail.png) — system role detail, Overview tab
- [docs/designs/roles-permissions/roles-permissions.system.permissions.png](../designs/roles-permissions/roles-permissions.system.permissions.png) — system role Permissions tab (read-only)
- [docs/designs/roles-permissions/roles-permissions.custom.detail.png](../designs/roles-permissions/roles-permissions.custom.detail.png) — custom role detail, Overview tab
- [docs/designs/roles-permissions/roles-permissions.custom.permissions.png](../designs/roles-permissions/roles-permissions.custom.permissions.png) — custom role Permissions tab (editable)
- [docs/designs/roles-permissions/roles-permissions.custom.assigned-users.png](../designs/roles-permissions/roles-permissions.custom.assigned-users.png) — custom role Assigned users tab

Design elements that diverge from this spec (do not implement as drawn): the "Approval workflow" and "Sensitive" permission filter chips, the "Last updated · {actor}" attribution chip, the "Built-in role" status row on a Custom role mockup, the hardcoded permission denominator (65).

### Roles list page

- Page chrome: workspace shell from [0002-dashboard-shell-and-workspace-navigation.md](0002-dashboard-shell-and-workspace-navigation.md). Breadcrumb: `{workspace name} > Workspace > Roles & permissions`.
- Header: title `roles.list.title` ("Roles & permissions"), subtitle `roles.list.subtitle` ("Manage workspace and event access across your organization."). Right side: "Create role" primary button (hidden without `workspace.roles.create`).
- Scope tabs (pill variant): **Workspace roles** ({count}) · **Event roles** ({count}).
- Filter row: Search input, Sort dropdown (Name / Assigned users / Last updated), Type filter (All / System / Custom).
- Two grouped sections inside the active scope tab:
  - **System** — list of seeded system roles for that scope. Always present (workspace: 6 roles; event: 4 roles per 0001 seeds).
  - **Custom** — list of `is_system = false`, non-deleted roles for the active workspace and scope. Empty-state CTA "Create role" when this section is empty.
- Row columns: Role name + description, Type pill (System / Custom), Assigned users count, Permissions count "N of M". Row click opens the detail drawer.
- Soft-deleted custom roles are hidden from the list by default. A future toggle could surface them; out of scope.

### Role detail drawer

- Header: role name (bold) + Type pill (System / Custom) + Scope pill (Workspace / Event). Right: "Duplicate role" primary button (hidden without `workspace.roles.create`); kebab menu containing "Delete role" for custom roles when permitted; close.
- Meta row: assigned-user count · permission count · "Built-in role" badge for system roles. The "Updated {date}" line shows `updated_at`; no actor attribution is rendered (see [Non-Goals](#non-goals--out-of-scope)).
- For system roles, the drawer renders a top-of-tab info `AlertMessage` (info tone): "System role. Built-in permissions cannot be edited. Duplicate this role to customize access." with an inline "Duplicate role" button.
- Tabs (pill variant): **Overview** · **Permissions** ({count}) · **Assigned users** ({count}).

#### Overview tab

- **Role overview** section:
  - Role name input (1–60, required) — read-only for system roles.
  - Description textarea (≤500) — read-only for system roles.
- **Details** section: structured table:
  - Type — "System" or "Custom".
  - Scope — "Workspace scope" or "Event scope".
  - Permissions — "N of M enabled".
  - Assigned users — "N users".
  - Last updated — `updated_at` formatted locale-aware. No actor attribution.
  - Status — "Built-in role · Cannot be deleted" for system roles; "Custom role" for active custom roles; "Soft-deleted on {date}" for deleted custom roles surfaced via direct link.

#### Permissions tab

- Search input (filters within categories) + filter chips: **All / Enabled / Disabled** (no "Approval workflow", no "Sensitive").
- "Expand all / Collapse all" controls.
- Per category card (Workspace / Members / Roles / Events / Activity, plus any future catalog categories): category title + "N of M enabled" + category-level toggle ("All N enabled when all are on") + chevron. Expand reveals per-permission rows.
- Per permission row: toggle + permission name + helper copy from `Permission.description`. Rows for permission keys that are not valid for the role's scope are hidden entirely.
- Toggling triggers client-side dirty tracking. A sticky footer renders "{n} changes pending · Discard · Save changes" when at least one toggle differs from the saved state. Save fires `updateRolePermissions(roleId, permissionKeys)` with the full desired set.
- For system roles, every toggle renders with `aria-disabled="true"` and the rows are not interactive.

#### Assigned users tab

- Header: "Assigned users ({count})" + "+ Assign user" button (hidden without the relevant membership-mutation permission, see [Permissions](#permissions)).
- For workspace-scope roles: list of `WorkspaceMember` rows backed by `Role.assignedMembers`. Each row shows avatar, name, email, "Workspace" pill. A separate sub-list shows open pending invitations bound to this role (backed by `Role.assignedInvitations`) with a "Pending invite" badge.
- For event-scope roles: list of `EventMembership` rows backed by `Role.assignedEventMemberships`. Each row shows the workspace member's avatar/name/email plus the event name and date range and an "Event" pill.
- Row click navigates to the relevant member detail in [0006-workspace-members-and-invitations.md](0006-workspace-members-and-invitations.md) (closes the role drawer, opens the member drawer). Active rows route to `/:workspaceSlug/members/:workspaceMembershipId`; pending-invitation rows route to `/:workspaceSlug/members/invitations/:invitationId`, matching the path-based child routes defined in 0006.
- Pagination via cursor connection; "Load more" at the bottom.
- Empty state: "No users assigned yet." (`roles.detail.assignedUsers.empty`).

#### Assign user flow

- "+ Assign user" opens a sub-dialog:
  - For workspace-scope role: combobox of workspace members not yet on this role; submit calls `updateWorkspaceMemberRole`.
  - For event-scope role: combobox of workspace members + combobox of events in the workspace; submit calls `grantEventMembership`.
- The "+ Assign user" button is hidden when the target role is soft-deleted (`deleted_at IS NOT NULL`). Restore the role first; deleted roles cannot receive new assignments. Mirrors the duplicate-from-deleted-role rejection rule.
- Permission rules and backend protections from [0006-workspace-members-and-invitations.md](0006-workspace-members-and-invitations.md) apply.

### Create role / Duplicate role

- Triggered by "Create role" (empty form) or "Duplicate role" (pre-filled form).
- Drawer opens in Create mode at `/:workspaceSlug/settings/roles/new?scope=…` or `/:workspaceSlug/settings/roles/:sourceId/duplicate`.
- Fields: Scope picker (Workspace / Event) — locked after create, and pre-locked when duplicating; Name input; Description textarea; Permissions tab interactive from the start (form treats the unsaved role as a fresh draft with the chosen permission set).
- Save submits `createRole(workspaceId, { scope, name, description, permissionKeys })`. Successful response replaces the route to the newly created role's detail at `/:workspaceSlug/settings/roles/:newId`.
- Discard closes the drawer without saving.

### Soft delete and restore

- Kebab "Delete role" opens a destructive confirm dialog:
  - When `assignedMemberCount > 0` OR open invitations OR event memberships exist: the confirm dialog renders a rejection-style message with the assignment count(s) and a primary action "Open assigned users" (switches to the Assigned users tab). No `deleteRole` mutation is fired.
  - When unassigned: dialog asks "Delete {role name}? Members and invitations can no longer reference this role until it is restored." Confirm fires `deleteRole(roleId)`.
- Restoring a soft-deleted role is surfaced via a small "Restore role" pill near the Status field in the Overview tab (visible only when the role is deleted and the viewer holds `workspace.roles.restore`). Clicking opens a neutral confirm dialog.

### Loading, empty, error, no-results

- **Loading**: list skeleton rows; drawer skeleton sections per tab.
- **Empty Custom section**: "No custom roles yet" with a "Create role" CTA. The System section is never empty (seeds always present).
- **No search results**: `Empty` block with "No roles match this search." plus a "Clear search" action.
- **Error**: page-level `AlertMessage` with retry; mutation errors via destructive toast.
- Specific mutation rejection mappings (mapped to `roles.errors.*`):
  - `role_name_taken` → field error on name.
  - `role_name_invalid` → field error on name.
  - `role_description_too_long` → field error on description.
  - `role_permission_key_unknown` / `role_permission_key_duplicate` / `role_permission_key_wrong_scope` → inline toggle warning + form-level toast.
  - `role_permissions_empty_with_assignments` → form-level toast.
  - `role_in_use` (on delete) → handled by the rejection dialog described above.
  - `role_name_conflict_on_restore` → form-level toast.
  - `role_is_system` (on mutation) → silent (should not happen if UI gates are correct); maps to generic toast otherwise.
  - `permission_denied` → destructive toast.

### Destructive actions

- Delete custom role: see above. Backend enforces `workspace.roles.delete` plus assignment guard. UI mirrors.
- Toggling a permission off: warning surfaces if the toggle would leave the role with an empty set while assigned (handled at save time, not toggle time, because intermediate states are allowed).
- Discard unsaved changes when closing the drawer: warn with a neutral confirm dialog.

### Mobile

- List uses DataTable mobile-list collapse: each row stacks name + description + type pill + counts.
- Scope tabs (Workspace / Event) collapse to a select on narrow widths.
- Drawer becomes a full-height bottom sheet.
- Permission category cards collapse to full-bleed accordions.
- Sticky pending-changes footer remains full-width above the safe area.

### Keyboard and focus

- Drawer focus trap; Escape closes (warns if pending changes).
- Cmd/Ctrl+Enter submits the active form (Overview save or Permissions save).
- Permission toggles are keyboard-operable (Space to toggle, Enter to toggle).
- Category accordions use proper `aria-expanded`.

### Accessibility

- Each permission toggle row has an accessible name composed of permission name + current state + dependency hint (when applicable).
- Status pills (System / Custom / Workspace / Event) include text labels in addition to the leading icon; color is supplementary.
- The pending-changes footer is a `role="region"` with `aria-label="Unsaved changes"`; Save is the form's submit button.
- System role read-only state is announced via `aria-disabled` on every interactive control.
- Toasts use `role="status"` (success/info) or `role="alert"` (destructive) appropriately.

### i18n

- New namespace: `roles.*` (e.g. `roles.list.title`, `roles.detail.tabs.permissions`, `roles.detail.permissions.filter.all`, `roles.errors.roleInUse`, `roles.detail.assignedUsers.empty`).
- Shared namespaces: `common.*` (Save, Discard, Cancel, Delete), `errors.*` (generic), and `members.*` (when navigating to a member detail).

## Test Plan

Backend coverage for the mutations is already specified in [0001-core-foundation.md §Test Plan](0001-core-foundation.md). This spec adds:

### Backend integration

- `Role.assignedMemberCount` returns the correct total for both scope categories; verified across workspaces (isolation).
- `Role.assignedMembers` returns only workspace memberships for workspace-scope roles (empty for event-scope).
- `Role.assignedEventMemberships` returns only event memberships for event-scope roles (empty for workspace-scope).
- `Role.assignedInvitations` returns open invitations for workspace-scope roles (empty for event-scope).
- `createRole` records `role.created` with `scope` in metadata.
- `updateRole` records `role.updated` with `{ field: { from, to } }` for name and description.
- `updateRolePermissions` records `role.permissions_changed` with `{ added, removed, final_count }` and does NOT include the full final set.
- `deleteRole` sets `deleted_at` and records `role.deleted`; never hard-deletes the row.
- `restoreRole` clears `deleted_at` and records `role.restored`.
- Permission set validation: unknown keys rejected; duplicates rejected; scope mismatch rejected; empty set on assigned role rejected.
- System role mutation attempts rejected via every endpoint (`updateRole`, `deleteRole`, `restoreRole`, `updateRolePermissions`).
- Duplicate-from-deleted-role is rejected.

### Backend repository/DataLoader

- Batch helpers (`workspaceMembershipsRepo.countByRoleIds`, `eventMembershipsRepo.countByRoleIds`, `workspaceInvitationsRepo.countOpenByRoleIds`) return correctly partitioned counts.
- DataLoader keyed on role id batches the count computations.

### Dashboard tests (minimal and critical)

Per [operating-manual.md §13](../dev/operating-manual.md) and the dashboard testing rules in [`apps/dashboard/CLAUDE.md`](../../apps/dashboard/CLAUDE.md): use Vitest `*.test.ts` for pure logic, hooks, decision helpers, and error mapping co-located beside the helper. Do not add `*.test.tsx`, React Testing Library, jsdom, route integration tests, or MSW unless the dashboard testing convention changes. Destructive-action safety and security-adjacent UI gating are verified manually via the preview workflow against the acceptance criteria below.

#### Dashboard unit (Vitest, pure logic) — `*.test.ts`

Co-locate beside the helper.

- **Replace-set diff builder**: given saved + pending permission key sets, returns `{ added, removed, final }`. The `final` array drives the `updateRolePermissions` payload; backend metadata `{ added, removed, final_count }` is computed from this.
- **Scope-aware permission key filter**: event-scope role hides workspace administration / member management / role-management keys entirely; workspace-scope role permits every catalog key. The filter result drives both the visible Permission rows and the category-batch-toggle inputs (defense-in-depth — the backend also rejects out-of-scope keys, but the UI must never offer them).
- **Duplicate name suffix**: given a source name and existing non-deleted names in the same `(workspace_id, scope)`, returns the next free " (copy [n])" name.
- **Delete-role branch selector**: given `assignedMemberCount`, open-invitation count, and event-membership count, returns either `{ kind: 'rejection', counts }` or `{ kind: 'confirm' }`. The branch determines whether `deleteRole` fires at all.
- **Mutation error mappers** (`use-create-role`, `use-update-role`, `use-update-role-permissions`, `use-delete-role`, `use-restore-role`): documented error codes map to the documented `roles.errors.*` keys; `role_permissions_empty_with_assignments` maps to the form-toast key plus link target; unknown errors map to the generic destructive toast key.

#### Manual preview-workflow checklist (no automated dashboard component tests)

These are verified in the preview workflow against the spec acceptance criteria. Document the run in the implementation handoff.

- **Security gating — system role detail is fully read-only**: across all three tabs (Overview, Permissions, Assigned users), every editable control on a system role renders `aria-disabled="true"`; clicks on toggles / name input / description textarea fire no mutation. Only Duplicate role is actionable. Verify the read-only state holds even for an Owner caller — this is a data-decision (`isSystem = true`), not a permission gate.
- **Destructive safety — delete-role assigned-branch rejection**: a custom role with `assignedMemberCount > 0` (or open invitations / event memberships) opens the rejection-style dialog with the assignment counts and an "Open assigned users" link. Confirming the (non-existent) action fires no `deleteRole` mutation; the link navigates to the Assigned users tab.
- **Destructive safety — delete-role unassigned confirm**: a custom role with zero assignments opens the confirm dialog with the documented copy; Confirm fires `deleteRole`; Cancel fires nothing; Escape behaves as Cancel.

All other rendered scenarios (list, drawer chrome, tab switching, create / duplicate, Overview edits, permission editor interactions, restore role pill, assigned users tab, assign user sub-dialog, mobile breakpoints, accessibility audit) are also verified manually via the preview workflow against the acceptance criteria below.

### Acceptance Criteria

1. Roles list renders at `/:workspaceSlug/settings/roles` and shows both Workspace roles and Event roles tabs, each with System and Custom sections.
2. The Permissions tab does not expose "Approval workflow" or "Sensitive" filter chips; only `All`, `Enabled`, `Disabled` are present.
3. Role detail drawer is reachable via the path-based child route `/:workspaceSlug/settings/roles/:roleId`; tabs are controlled via nested child segments (`/permissions`, `/assigned-users`); the index render is the Overview tab.
4. System role detail is fully read-only across Overview, Permissions, and Assigned users tabs; only Duplicate role is actionable.
5. A user with `workspace.roles.create` can create a custom role in either scope; `role.created` is recorded with `scope` in metadata.
6. A user with `workspace.roles.update` can edit a custom role's name and description; `role.updated` is recorded with `{field:{from,to}}` metadata.
7. A user with `workspace.roles.permissions.update` can save a permission set via replace semantics; `role.permissions_changed` is recorded with `{ added, removed, final_count }`.
8. Permission save rejects unknown keys, duplicates, scope-mismatched keys, and empty sets on assigned roles.
9. A user with `workspace.roles.delete` can soft-delete an unassigned custom role; `role.deleted` is recorded; the row is preserved with `deleted_at` set; never hard-deleted.
10. Deleting an assigned custom role is rejected with an actionable rejection message that surfaces assignment counts.
11. A user with `workspace.roles.restore` can restore a soft-deleted custom role; name conflicts within `(workspace_id, scope)` are rejected.
12. Duplicate role creates a custom role with the source's permission set copied and the scope locked.
13. Duplicating a deleted role is rejected.
14. Assign user from a workspace-scope role calls `updateWorkspaceMemberRole`; from an event-scope role calls `grantEventMembership`. No new mutations are introduced.
15. System role mutation attempts (`updateRole`, `deleteRole`, `restoreRole`, `updateRolePermissions`) are rejected at the backend regardless of UI state.
16. Activity metadata for role events never contains raw tokens, hashes, raw URLs, storage keys, passwords, or secrets.
17. The role detail omits any "Last updated by" actor attribution in MVP.
18. The role detail omits any "Built-in role · Cannot be deleted" status line on custom roles.
19. The permission count denominator is computed at read time from the live `permissionCatalog`, not from a hardcoded value.
20. New copy is localized under `roles.*` in `@runsheet/i18n`.

## Open Questions

The following are deferred. None blocks task generation; each is acceptable to defer.

- **"Last updated by" actor attribution on roles.** Adding it requires a new `roles.updated_by` column (a domain change to [users-roles-and-permissions.md](../domains/users-roles-and-permissions.md) and to 0001's schema). Alternatively, the value can be derived from the most recent `role.updated` / `role.permissions_changed` activity row. Until product decides, the role detail omits the attribution.
- **Permission classification ("Approval workflow", "Sensitive").** The current catalog has only `category`. Adding a classification axis would require a domain change. Out of scope.
- **Capping a custom role's permission set to the caller's effective set.** Today, role mutations are Owner-only, and Owners hold every key, so the issue is moot. If product later lets non-Owner roles manage roles, a guard preventing "grant what you don't have" may be required. Flagged for future review.
- **Promoting Admin to manage roles.** [0001-core-foundation.md §Decisions Applied](0001-core-foundation.md): role-management mutations are Owner-only in MVP. Future.
- **Duplicating the Owner system workspace role.** Allowed today by the validation rules but produces a custom workspace role with every operational event permission workspace-wide. Whether this should be restricted (or guarded) is open. If restricted, the rule would be "duplicating a role whose `key = 'owner'` requires Owner caller" — already true since duplicate is `workspace.roles.create` which is Owner-only.
- **Renaming a custom role with assigned users.** Allowed today; no extra protection. Whether to confirm or block is open.
- **Soft-deleted roles in the list.** This spec hides them by default. A future "Include archived" toggle could surface them.

## Rollout/Migration Notes

- **Depends on 0001**: every mutation, validation, and protection used here is defined in 0001. No new migrations are needed.
- **Independent of 0005 and 0006**: this spec can ship in parallel with workspace settings and members & invitations.
- **No migrations**: no schema changes. New GraphQL read fields are SDL-only.
- **i18n keys**: add the `roles.*` namespace in `packages/i18n/src/locales/en/` during implementation.
- **No feature flag** is required.

(See [Design References](#design-references) for the `roles-permissions.list` file-extension note.)

### Implementation phasing (guidance for task planning)

The task planner should sequence work so each phase is independently testable and reviewable. Recommended order:

1. **Read-only roles list and detail first.** Add the new SDL read fields under [New GraphQL read fields](#new-graphql-read-fields) (`Role.assignedMemberCount`, `Role.assignedMembers`, `Role.assignedEventMemberships`, `Role.assignedInvitations`), repository batch helpers, and DataLoaders. Wire `/:workspaceSlug/settings/roles` with the Workspace/Event scope tabs and System/Custom sections. Add the role detail drawer with Overview and Assigned users tabs in read-only mode for both system and custom roles, plus the Permissions tab read-only (no toggling yet). This phase lets Admins and Owners browse roles end-to-end before any role mutation lands.
2. **Custom role create, duplicate, and edit (Overview).** Wire `createRole` (empty form), the Duplicate role action (`createRole` with copied permissions), and `updateRole` for name and description. Lock scope after creation. Surface inline validation and error mappings.
3. **Permissions editor.** Wire `updateRolePermissions` with replace-set semantics, the sticky pending-changes footer, the `All / Enabled / Disabled` filter chips, and the category accordions. Enforce scope-aware key validation, empty-set guard against assigned roles, and the system-role read-only state.
4. **Assigned users tab — assign and unassign hand-off.** Wire the Assign user sub-dialog and the row navigation to the member detail in [0006-workspace-members-and-invitations.md](0006-workspace-members-and-invitations.md). For workspace-scope roles, hand off to `updateWorkspaceMemberRole`; for event-scope roles, hand off to `grantEventMembership` with an event picker. Hide the Assign user button when the role is soft-deleted.
5. **Delete and restore.** Wire `deleteRole` with the assigned-vs-unassigned dialog branches, and `restoreRole` from the Overview Status field. Cover the rejection-with-counts path on assigned-role delete and the name-conflict path on restore.
6. **Tests.** Cover both backend integration scenarios listed under [Test Plan](#test-plan) and dashboard component/integration tests across the surfaces above. Verify permission-aware UI for Owner (full mutation access) and Admin (read-only across the surface), and that Viewer / Event Creator / Guestlist Manager / Check-in Staff cannot reach the route.

Phases 1–2 unblock visible value (browse, create, edit). Phase 3 is the biggest UI slice (permission catalog rendering) and depends on Phase 1's read fields. Phases 4–5 round out the surface. Phase 6 lives alongside each preceding phase; testing should not be left until the end.
