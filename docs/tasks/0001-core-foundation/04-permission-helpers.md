# 04. Permission helpers, guards, and loaders

## Goal

Land the shared authorization primitives that resolvers from tasks 06–08 will call. Workspace-scoped permission guard + event-scoped permission union helper + protection helpers (last-owner, Owner-target, role-delete guard, scope-aware permission-set validator), plus the per-request DataLoaders listed in spec §Loaders. Guards fail closed; user-facing errors use stable `extensions.code` values.

## Context

Spec §Permission Rules defines two canonical helpers:

- `resolveMembershipAccess(userId, workspaceId)` — workspace membership + role + permission set, used for workspace-scoped checks and as the workspace-role half of event-scoped checks.
- `loadEventMembershipPermissions(workspaceMembershipId, eventId)` — union of permission keys from `event_memberships` for that pair, used as the event-membership half of event-scoped checks.

For event-scoped actions, the effective permission set is the union of the workspace role's permissions and the applicable event membership role permissions for the target event.

Sources of truth, cited by section name:

- [docs/specs/0001-core-foundation.md](../../specs/0001-core-foundation.md) §Permission Rules (the canonical helpers and their authorization sequences), §Validation Rules (the scope-aware permission-set rules: unknown, duplicates, cross-scope, empty-set-when-assigned), §Relationships and Ownership Rules (last-owner invariant, Owner-target rule), §Loaders (the DataLoader list).
- [AGENTS.md](../../../AGENTS.md) §5 (loaders constructed per request inside `createGraphQLContext`; batch functions call `getDb()` lazily; guards in `src/core/graphql/guards.ts`), §8 (Owner system workspace role resolution by `(key = 'owner', scope = 'workspace', is_system = true)`), §11 (logger rules — never log GraphQL variables, tokens, cookies, hashes).
- [docs/ai/CONVENTIONS.md](../../ai/CONVENTIONS.md) §Permission Naming.

Domain context: [docs/domains/users-roles-and-permissions.md](../../domains/users-roles-and-permissions.md).

`docs/specs/0001-core-foundation.md` is the source of truth. If this task file and the spec diverge, follow the spec and update this task file in a separate documentation correction.

## Files likely touched

Likely paths, to be adapted to existing repo conventions:

- `apps/api/src/modules/workspaces/members/access.ts` — `resolveMembershipAccess(db, userId, workspaceId)` → `{ membership, role, permissionKeys: Set<string> }`.
- `apps/api/src/modules/workspaces/members/last-owner.ts` — guard that rejects when an action would leave fewer than one active Owner membership.
- `apps/api/src/modules/workspaces/members/owner-target.ts` — guard that rejects when a member-management action targets an Owner-system-role membership and the caller isn't an Owner.
- `apps/api/src/modules/workspaces/roles/guards.ts` — verifies a custom role has no non-removed memberships, no active invitations (workspace scope), and no `event_memberships` (event scope) before `setDeletedAt`.
- `apps/api/src/modules/workspaces/roles/permissions.ts` — scope-aware validator: rejects unknown keys, duplicates, cross-scope keys; enforces empty-set-only-when-unassigned.
- `apps/api/src/modules/events/helpers/load-event-membership-permissions.ts` — `loadEventMembershipPermissions(db, workspaceMembershipId, eventId)` returning the union of permission keys.
- `apps/api/src/modules/events/helpers/event-permission-union.ts` — combines workspace-role + event-membership permission sets for `(membership, event)` and checks a required key (used by event-scoped guards inside the events module).
- `apps/api/src/core/graphql/guards.ts` (existing) — extend with a workspace-scoped permission guard that calls `resolveMembershipAccess` and asserts the required key.
- `apps/api/src/core/graphql/loaders/index.ts` (existing) — register the DataLoaders listed below.

If the repo has an existing module/repository/config/test naming convention, follow the existing convention over the suggested path.

## Required behavior

- `resolveMembershipAccess(db, userId, workspaceId)`:
  - Joins `workspace_memberships → roles`.
  - Returns the active membership, its role, and the role's `permissions` JSONB array as `Set<string>`.
  - Returns null / throws an `ApiError` consistent with the existing guard pattern if no active membership exists.
- Workspace-scoped permission guard (in `core/graphql/guards.ts`):
  - Inputs: `ctx`, `workspaceId`, `requiredKey`.
  - Authenticates user, resolves the active workspace membership for the target workspace, asserts `requiredKey` is in the permission set.
  - **Fails closed.** Missing user → unauthenticated error; missing membership → forbidden; missing permission → forbidden. All three return stable `extensions.code` values (e.g. `UNAUTHENTICATED`, `FORBIDDEN`) — never raw permission keys as user-facing copy. Internal logs may include the permission key for debugging (permission keys are not secrets; logs still satisfy AGENTS.md §11 — no GraphQL variables, tokens, cookies, hashes).
- `loadEventMembershipPermissions(db, workspaceMembershipId, eventId)`:
  - Returns `Set<string>` — the union of permission keys across every `event_memberships` row for that pair, resolved through the role's `permissions` JSONB.
- Event-permission union helper:
  - Inputs: the resolved workspace-role permission set and the event-membership permission set for `(membership, event)`.
  - Output: union as `Set<string>`. The events module's guards check `requiredKey ∈ union` and fail closed on miss.
- Last-owner protection helper:
  - Verifies that the action would leave at least one membership with `role_id = Owner` and `status = 'active'` after applying the change. Used by `updateWorkspaceMemberRole` and `removeWorkspaceMember`.
  - Owner role resolved by `(key = 'owner', scope = 'workspace', is_system = true)` — never a hardcoded UUID.
- Owner-target protection helper:
  - When a member-management mutation targets a membership whose current role or new role is the Owner system workspace role, the caller's role must also be the Owner system workspace role.
- Role-delete guard:
  - Custom workspace role: reject deletion when any non-removed workspace membership OR active workspace invitation references the role.
  - Custom event role: reject deletion when any `event_memberships` row references the role.
  - On success, callers proceed to `roles.repo.setDeletedAt`.
- Scope-aware permission-set validator (used by `createRole` initial permissions and `updateRolePermissions`):
  - Reads `PERMISSION_CATALOG`, `WORKSPACE_PERMISSIONS`, and `EVENT_PERMISSIONS` from `apps/api/src/db/seeders/permissions.ts` (owned by task 02). Does not duplicate the catalog inside the workspaces module.
  - Rejects unknown keys (not in `PERMISSION_CATALOG`).
  - Rejects duplicate keys.
  - Rejects keys that are not valid for the target role's `scope`: a role with `scope = 'event'` may receive only keys in `EVENT_PERMISSIONS`; a role with `scope = 'workspace'` may include any key in `WORKSPACE_PERMISSIONS` (workspace roles may carry workspace-wide operational event permissions).
  - Rejects an empty set when the role has any non-removed memberships referencing it. Empty set is allowed only on unassigned custom roles.
- DataLoaders (`core/graphql/loaders/index.ts`) added per spec §Loaders:
  - `workspaceById`, `roleById`, `permissionKeysByRoleId`, `eventById`, `eventDatesByEventId`, `workspaceMembershipByUserAndWorkspace`, `eventMembershipsByMembership`, `eventMembershipPermissions` (keyed on `(membershipId, eventId)`).
  - Constructed per request inside `createGraphQLContext` (AGENTS.md §5). Batch functions call `getDb()` lazily and never start their own connection.

## Out of scope

- Resolver implementation, mappers, validation schemas (tasks 06–08).
- GraphQL SDL (task 05).
- Activity log writer helper (task 09).
- 0002 files/media and 0004 dashboard implementation (`react-hook-form` + `zodResolver` wiring, `@runsheet/ui` primitive usage including `EmptyState`, `Field`, `Spinner`).

## Acceptance criteria

- [ ] `resolveMembershipAccess` and `loadEventMembershipPermissions` exist with the signatures above and are tested.
- [ ] Workspace-scoped permission guard is exported from `core/graphql/guards.ts` and uses stable `extensions.code` values for unauthenticated/forbidden cases; no permission key appears in user-facing error copy.
- [ ] Event-permission union helper unions workspace-role and event-membership permission sets and checks a required key.
- [ ] Last-owner protection, Owner-target protection, role-delete guard, and the scope-aware permission-set validator exist with the behaviors above.
- [ ] DataLoaders listed in spec §Loaders are registered, constructed per request inside `createGraphQLContext`, and call `getDb()` lazily.
- [ ] No helper hardcodes a UUID for any system role.
- [ ] Helpers do not import from `apps/api/src/app/...` — they read state from the supplied `db` and the request context per AGENTS.md §5.
- [ ] Implementation remains within this task's scope and does not implement later tasks.
- [ ] Existing project conventions are followed over suggested paths when they differ.
- [ ] Targeted tests for this task are added or explicitly deferred with a reason.

## Test expectations

Tests for this task are selective. Do not test helpers merely because they exist. Test fail-closed authorization behavior, permission-set validation, Owner protections, role-delete reference guards, event permission union behavior, and loader shape/type integration where useful.

Unit tests, no DB:

- `permission-set-validator`: unknown keys, duplicate keys, cross-scope keys, `event.create` rejected for event roles, empty assigned role rejection, valid workspace/event subsets.
- `owner-target-protection`: non-Owner caller cannot manage a target whose current or next role is Owner; Owner caller can.
- `role-scope-assertions`: workspace/event scope mismatch rejection.
- `event-permission-union`: required permission can come from either workspace-role permissions or event-membership permissions.

Integration tests, gated on `TEST_DATABASE_URL` via the repository test helper:

- `last-owner-protection`: rejects removing or demoting the only active Owner; allows the same operation when another active Owner remains.
- `role-delete-guard`: rejects system roles, roles assigned to active members, roles referenced by active invitations, and event roles referenced by event memberships; allows unassigned custom roles.
- `load-event-membership-permissions`: returns the union of permissions from all event-membership roles for a membership/event pair; returns an empty set when none exist.
- `requireWorkspacePermission`: unauthenticated users fail with `UNAUTHENTICATED`; non-members and members without the required permission fail with `FORBIDDEN`; authorized members get `MembershipAccess`.

A lightweight loader-construction test verifies the loader shape and that `getDb()` is not called during construction. Batch behavior is deferred to resolver-level tests or future loader-specific tests if needed.

## Testing principle

Focus on authorization failures, cross-scope safety, Owner protection, and permission union semantics. Avoid tests that only verify DataLoader internals, Set mechanics, repository roundtrips, or static constants.

## Dependencies on earlier tasks

- 01. Database schema and migrations — tables that helpers/guards query (memberships, roles, event memberships).
- 02. Seed roles and permissions — Owner system role resolution by `(key, scope, is_system)` and the permission catalog (`PERMISSION_CATALOG`, `WORKSPACE_PERMISSIONS`, `EVENT_PERMISSIONS`) at `apps/api/src/db/seeders/permissions.ts`, consumed by the scope-aware validator.
- 03. Repository layer — the repos these helpers compose over.
