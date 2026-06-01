# 06. Workspace, role, and member-management resolvers

## Goal

Implement workspace CRUD, the generic custom-role CRUD that covers both workspace and event scope, role-permission updates, the workspace / role / member / permission-catalog queries, and the post-invitation member-management mutations (`updateWorkspaceMemberRole`, `removeWorkspaceMember`). Wire the workspaces module slice into `apps/api/src/modules/resolvers.ts`. Activity rows are written inline via `activityLogRepo.insert` or marked with `TODO(0001-09)`.

This ticket is intentionally larger than the other resolver tickets and **may be implemented as two PRs** — 06a workspace create/update/read; 06b roles, permissions, and member management. If split, both PRs still belong to task 06 and the task is not complete until **all** acceptance criteria pass. Do not close task 06 after only 06a.

## Context

Spec §API / Handler Changes places workspace CRUD, generic role CRUD, member management, and the workspace/role queries inside the workspaces module. Custom-role mutations are Owner-only in MVP because role-management permissions are seeded only to the Owner system workspace role (spec §Permission Rules). Member-management mutations enforce last-owner, Owner-target, and self-removal-blocked rules per spec §Validation Rules and §Permission Rules.

Sources of truth, cited by section name:

- [docs/specs/0001-core-foundation.md](../../specs/0001-core-foundation.md) §API / Handler Changes (Query / Mutation / Module structure), §Validation Rules (workspace + roles + member sections), §Permission Rules (action → permission key map; last-owner / Owner-target), §State Transitions (workspace membership; role), §Bootstrap, §Activity Log, §Test Plan.
- [AGENTS.md](../../../AGENTS.md) §4 (module structure: `<domain>.module.ts`, `<domain>.resolvers.ts`, `mutations/<name>.ts`, `queries/<name>.ts`, helpers/), §5 (resolver workflow; resolvers read `ctx`; resolvers import `logger` from `@runsheet/observability` directly; no service / use-case layer), §8 (Owner role resolution by `(key, scope, is_system)`; email normalization via `apps/api/src/modules/auth/helpers/email.ts` `normalizeEmail`), §10 (imports / aliases).
- [docs/ai/CONVENTIONS.md](../../ai/CONVENTIONS.md) §Soft-Delete Conventions (role delete sets `deleted_at`; never hard-deletes), §Permission Naming, §Activity Conventions.
- [docs/ai/AGENTS.md](../../ai/AGENTS.md) §Do Not Invent, §MVP Limits.

Domain context: [docs/domains/workspaces.md](../../domains/workspaces.md), [docs/domains/users-roles-and-permissions.md](../../domains/users-roles-and-permissions.md).

`docs/specs/0001-core-foundation.md` is the source of truth. If this task file and the spec diverge, follow the spec and update this task file in a separate documentation correction.

## Files likely touched

Likely paths, to be adapted to existing repo conventions:

- `apps/api/src/modules/workspaces/module.ts` — exports the slice + (empty in MVP) routes plugin per AGENTS.md §4.
- `apps/api/src/modules/workspaces/resolvers.ts` — slice composer using `satisfies Pick<...>` per AGENTS.md §5.
- `apps/api/src/modules/workspaces/workspace/mapper.ts` — DB row → `Workspace` GraphQL shape.
- `apps/api/src/modules/workspaces/roles/mapper.ts` — DB row → `Role` shape (resolves `permissions` from JSONB keys through the catalog).
- `apps/api/src/modules/workspaces/members/mapper.ts` — DB row → `WorkspaceMember` shape (enum casing: DB lowercase `active`/`removed` → GraphQL `ACTIVE`/`REMOVED`).
- `apps/api/src/modules/workspaces/queries/{my-workspaces,workspace,workspace-members,roles,permission-catalog}.ts`.
- `apps/api/src/modules/workspaces/mutations/{create-workspace,update-workspace,create-role,update-role,delete-role,restore-role,update-role-permissions,update-workspace-member-role,remove-workspace-member}.ts` — one full handler per file.
- `apps/api/src/modules/workspaces/workspace/slug.ts` — slug generation (lowercase, hyphenation, transliteration, collision suffixing); regex `^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$`, 1–60 chars.
- `packages/validation/src/index.ts` — add zod schemas for every mutation input (or per the existing validation organization). Schemas remain portable for 0004's `zodResolver` usage: no DB / fetch / request-context / Node-only / environment-specific imports.
- `apps/api/src/modules/resolvers.ts` — register the workspaces slice.

**Module-file naming.** All modules use the folder-scoped convention (`module.ts`, `resolvers.ts`, `mapper.ts`, etc.).

If the repo has an existing module/repository/config/test naming convention, follow the existing convention over the suggested path.

## Required behavior

- **Workspace mutations / queries (06a):**
  - `createWorkspace(input)`: any authenticated user. Generates a URL-safe slug from `name`, validates `1–80` chars, ensures global slug uniqueness with collision suffixing. Creates the workspace, then creates the creator's `workspace_memberships` row with `status = 'active'` and `role_id = Owner system workspace role` (resolved by `(key, scope, is_system)`). Writes `workspace.created` activity (target: workspace). **All three writes (workspace + Owner membership + activity row) run in a single transaction.**
  - `updateWorkspace(workspaceId, input)`: requires `workspace.update`. Optional `name` 1–80; optional `slug` validated against the regex and globally unique. Writes `workspace.updated` activity with changed-fields metadata in the `{ field: { from, to } }` shape.
  - `myWorkspaces`: returns the active workspace memberships for the authenticated user.
  - `workspace(id, slug)`: returns the workspace by id or slug; access requires an active membership.

- **Role mutations / queries (06b — applies to custom workspace + event roles):**
  - `roles(workspaceId, scope?, includeDeleted?)`: requires `workspace.roles.view`. Returns system roles + custom roles visible to the workspace, filtered by optional `scope`; honors `includeDeleted`.
  - `permissionCatalog`: requires `workspace.permissions.view`. Returns every catalog entry as `{ key, label, description, category }` by reading the `PERMISSION_CATALOG` constant from `apps/api/src/db/seeders/permissions.ts` (owned by task 02). Do not duplicate the catalog inside the workspaces module.
  - `createRole(workspaceId, input)`: requires `workspace.roles.create` (Owner-only in MVP). `input.scope ∈ {WORKSPACE, EVENT}`; `name` 1–60 unique among non-deleted custom roles of this workspace and scope (case-insensitive); optional `description` ≤500; optional `permissionKeys` validated by the scope-aware permission-set validator from task 04. System roles cannot be created. Writes `role.created` activity with `{ role_id, scope, is_system, workspace_id, name, initial_permission_count }`.
  - `updateRole(roleId, input)`: requires `workspace.roles.update`. Target must be a custom role (`is_system = false`) in this workspace and not deleted. `name`/`description` updatable; case-insensitive name uniqueness enforced within `(workspaceId, scope)`. System roles rejected. Writes `role.updated` with changed fields.
  - `deleteRole(roleId)`: requires `workspace.roles.delete`. Target must be a custom role and not deleted. Uses the role-delete guard from task 04 (rejects when assigned). Sets `deleted_at = now()` — never hard-deletes (CONVENTIONS §Soft-Delete Conventions). Writes `role.deleted` with `{ role_id, scope, workspace_id }`.
  - `restoreRole(roleId)`: requires `workspace.roles.restore`. Target must be a custom role and currently deleted. Reject if a non-deleted custom role with the same case-insensitive name and same `scope` already exists in this workspace. Clears `deleted_at`. Writes `role.restored`.
  - `updateRolePermissions(roleId, permissionKeys)`: requires `workspace.roles.permissions.update`. Target must be a custom role and not deleted. `permissionKeys` is the full desired set; the scope-aware validator from task 04 applies (unknown keys / duplicates / cross-scope / empty-set-when-assigned). Writes `role.permissions_changed` with `{ added, removed, final_count }`. **State change + activity row run in a single transaction.**

- **Member-management mutations / queries (06b):**
  - `workspaceMembers(workspaceId, status?)`: requires `workspace.members.view`.
  - `updateWorkspaceMemberRole(memberId, roleId)`: requires `workspace.members.update`. Target membership must be `active`. New `role_id` must reference a role with `scope = 'workspace'` and `deleted_at IS NULL`. Last-owner protection: reject if it demotes the last active Owner. Owner-target rule: if the target's current role or the new role is the Owner system workspace role, the caller must be an Owner (helper from task 04). Writes `workspace.member_role_changed` with `{ previous_role_id, new_role_id }`. **State change + activity row run in a single transaction.**
  - `removeWorkspaceMember(memberId)`: requires `workspace.members.remove`. Target must be `active`. Last-owner protection. Owner-target rule. Reject if caller targets themselves. Sets `status = 'removed'`, `removed_at = now()`. **Cascade-removes that workspace membership's event memberships in the same transaction** (via `event-memberships.repo.removeAllForMembership`). Writes `workspace.member_removed` (no separate per-event-membership activity entry is required).

- **General constraints (apply to every mutation in this ticket):**
  - Per-resolver files own input parsing (`@runsheet/validation`), DB calls via `@/db/repositories/*`, helpers, errors, and response mapping (AGENTS.md §5). No service / use-case / facade layer.
  - Email comparison / normalization uses the existing `normalizeEmail` helper at `apps/api/src/modules/auth/helpers/email.ts` (AGENTS.md §8). Do not invent a second rule.
  - Typed GraphQL errors use stable `extensions.code` values defined by spec / project conventions. Raw database errors / implementation messages are not surfaced to clients.
  - Mappers convert DB rows to GraphQL shapes including any enum casing conversion (DB lowercase → GraphQL `UPPER_SNAKE_CASE`). Mappers do not perform authorization decisions.
  - Each mutation either writes the canonical activity row inline (via `activityLogRepo.insert`) **or** leaves a `TODO(0001-09)` marker citing the exact activity type. Activity logging must not be silently forgotten.
  - Validation schemas remain portable for 0004's `zodResolver`: no DB / fetch / request-context / Node-only / environment-specific imports.
  - Slice registered in `apps/api/src/modules/resolvers.ts` via `satisfies Resolvers` composition (AGENTS.md §5).
  - Logger is imported from `@runsheet/observability` directly per AGENTS.md §11; positional `(obj, msg)` is forbidden — use `{ msg: "..." }`.

## Out of scope

- Invitation lifecycle (task 07).
- Event, event-date, and event-membership resolvers (task 08).
- Cross-cutting activity audit / shared writer helper (task 09).
- Comprehensive cross-cutting authorization tests (task 10).
- 0002 files/media and 0004 dashboard implementation (`react-hook-form` + `zodResolver` wiring, `@runsheet/ui` primitive usage including `EmptyState`, `Field`, `Spinner`).

## Acceptance criteria

- [ ] All operations listed in "Required behavior" exist as one-file-per-handler in `mutations/` or `queries/` and are composed in `apps/api/src/modules/workspaces/resolvers.ts` with `satisfies Pick<...>`.
- [ ] `apps/api/src/modules/workspaces/module.ts` exports the slice (and the routes plugin, empty in MVP) per AGENTS.md §4.
- [ ] Workspace creation creates the Owner membership and the activity row in the same transaction.
- [ ] `deleteRole` always sets `deleted_at`; no code path hard-deletes a role row.
- [ ] `updateRolePermissions` enforces unknown-key, duplicate, cross-scope, and empty-set-only-when-unassigned rules via the validator from task 04.
- [ ] `updateWorkspaceMemberRole` and `removeWorkspaceMember` enforce last-owner protection, Owner-target protection, and self-removal-blocked (the latter applies only to remove).
- [ ] Member removal cascades event memberships in the same transaction.
- [ ] Email comparison everywhere in this ticket uses `normalizeEmail` from `apps/api/src/modules/auth/helpers/email.ts`.
- [ ] Every mutation writes the canonical activity row inline or leaves a `TODO(0001-09)` marker citing the exact activity type.
- [ ] Typed GraphQL errors use stable `extensions.code` values; no raw DB errors leak.
- [ ] Validation schemas in `@runsheet/validation` are portable (no DB / fetch / request-context / Node-only imports).
- [ ] **Concurrency-sensitive paths verified:** last-owner protection holds under concurrent role-change / removal; slug uniqueness handles concurrent collisions; custom role name uniqueness (per workspace + scope, case-insensitive) handles concurrent create + restore conflicts.
- [ ] No service / use-case / facade layer added. Resolvers own orchestration; repositories own data access; helpers are small and local-first.
- [ ] Implementation remains within this task's scope and does not implement later tasks.
- [ ] Existing project conventions are followed over suggested paths when they differ.
- [ ] Targeted tests for this task are added or explicitly deferred with a reason.

## Test expectations

Mapped to spec §Test Plan bullets (Integration unless noted otherwise):

- **Unit (no DB):** slug generation (lowercase, hyphenation, transliteration, collision suffixing).
- **Workspace CRUD:** workspace creation makes the creator an active member referencing the Owner system workspace role; no event membership is created. `updateWorkspace` accepts valid name and slug; rejects malformed slug.
- **Role queries:** `roles(...)` returns roles filtered by workspace and optional `scope`; `includeDeleted` honored; custom roles do not leak across workspaces. `permissionCatalog` lists every key with `key/label/description/category`.
- **Custom role CRUD:** create/update/delete/restore/permissions-update work and record canonical activity; all role-management mutations are Owner-gated. System roles cannot be modified, deleted, or have their permissions changed. `deleteRole` rejects when assigned (non-removed memberships or active invitations or `event_memberships`); never hard-deletes. `updateRolePermissions` enforces unknown-key rejection, duplicate rejection, and empty-set rejection when assigned. Custom event role tests from spec §Test Plan "Custom event role tests" (case-insensitive name uniqueness per workspace+scope, event-scope-only validation, etc.).
- **Member management:** `updateWorkspaceMemberRole` and `removeWorkspaceMember` enforce last-Owner protection. Admin cannot demote or remove Owner-role members. `removeWorkspaceMember` rejects self-targeting and cascade-removes event memberships.
- **Concurrency:** integration tests demonstrating the concurrency-sensitive criteria above (using transaction-level retries or contention scenarios as the repo's test harness supports).

Product tests are co-located under `apps/api/src/modules/workspaces/` per AGENTS.md §13; DB-dependent tests use `*.integration.test.ts` and the shared helpers for `TEST_DATABASE_URL` setup/skips.

## Dependencies on earlier tasks

- 02. Seed roles and permissions — Owner system workspace role resolution, permission catalog used by `permissionCatalog` and the scope-aware validator.
- 03. Repository layer — `workspaces`, `roles`, `workspace-memberships`, `event-memberships`, and `activity-log` repos.
- 04. Permission helpers, guards, and loaders — workspace permission guard, last-owner / Owner-target protection, role-delete guard, permission-set validator, DataLoaders.
- 05. GraphQL SDL — generated types and `Query` / `Mutation` extensions for everything implemented here.
