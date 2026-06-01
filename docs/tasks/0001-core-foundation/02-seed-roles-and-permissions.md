# 02. Seed roles and permissions

## Goal

Define the canonical permission catalog (`PERMISSION_CATALOG`, `WORKSPACE_PERMISSIONS`, `EVENT_PERMISSIONS`) under `apps/api/src/db/seeders/permissions.ts`, and ship idempotent seeder functions under `apps/api/src/db/seeders/` that insert every system workspace role and system event role with the exact permission assignments listed in spec §Permission catalog. Composed by `seedSystemData(db)` in `apps/api/src/db/seeders/index.ts`. Re-running is a no-op.

## Context

Spec 0001 stores `roles.permissions` as a JSONB array of permission keys (per §Data Model Changes and AGENTS §MVP Limits). The application owns the catalog of valid permission keys; the database stores per-role assignments. System workspace roles and system event roles must exist globally for every workspace to authorize actions through the canonical authorization sequence in §Permission Rules.

This ticket centralizes seed data under `apps/api/src/db/seeders/` rather than under any feature module. **Runtime permission validation** (the scope-aware validator used by `createRole` / `updateRolePermissions`) stays in the workspaces module (task 04); seeders own only the static seed data. No environment-specific seed compositions (`src/db/seeds/development.ts`, `src/db/seeds/test.ts`, `src/db/seeds/production.ts`) are introduced in 0001 — system seeders are the only seed surface for this spec.

Sources of truth, cited by section name:

- [docs/specs/0001-core-foundation.md](../../specs/0001-core-foundation.md) §Permission catalog (catalog keys, categories, and the seeded role → permission map), §Data Model Changes (seed is keyed on `(scope, key) where is_system = true` and is idempotent), §Bootstrap (Owner role resolution by `(key = 'owner', scope = 'workspace', is_system = true)`).
- [docs/ai/CONVENTIONS.md](../../ai/CONVENTIONS.md) §Permission Naming (lowercase, dot-separated; preferred `domain.resource.action`).
- [docs/ai/AGENTS.md](../../ai/AGENTS.md) §MVP Limits, §Do Not Invent (do not invent labels, descriptions, or categories beyond the spec).

Domain context: [docs/domains/users-roles-and-permissions.md](../../domains/users-roles-and-permissions.md).

`docs/specs/0001-core-foundation.md` is the source of truth. If this task file and the spec diverge, follow the spec and update this task file in a separate documentation correction.

## Files likely touched

Likely paths, to be adapted to existing repo conventions:

- `apps/api/src/db/seeders/permissions.ts` — exports `WORKSPACE_PERMISSIONS`, `EVENT_PERMISSIONS`, and `PERMISSION_CATALOG`. Every catalog entry shaped as `{ key, label, description, category }`.
- `apps/api/src/db/seeders/roles.ts` — exports `SYSTEM_WORKSPACE_ROLES`, `SYSTEM_EVENT_ROLES`, and the idempotent `seedSystemRoles(db)` function.
- `apps/api/src/db/seeders/constants.ts` — shared seed constants, only if genuinely needed by both `permissions.ts` and `roles.ts`. Omit if a single owner is clearer.
- `apps/api/src/db/seeders/index.ts` — exports `seedSystemData(db)` which composes the system seeders (currently `seedSystemRoles`).
- The repo's existing seed/script convention — verify during implementation. If no seed script exists, add the smallest conventional wiring to invoke `seedSystemData(db)` (for example a root `pnpm db:seed` script that calls into `apps/api`, or a one-shot boot hook). Do not introduce a Drizzle SQL seed migration unless the repo already uses that pattern.

If the repo has an existing module/repository/config/test naming convention, follow the existing convention over the suggested path.

## Required behavior

- Permission catalog (`src/db/seeders/permissions.ts`): every permission key listed in spec §Permission catalog appears exactly once, exposed as `{ key, label, description, category }`. Categories are `workspace`, `members`, `roles`, `events`, `activity` per spec.
  - Workspace: `workspace.view`, `workspace.update`, `workspace.manage_settings`.
  - Members: `workspace.members.{view,invite,update,remove}`.
  - Roles: `workspace.roles.{view,create,update,delete,restore,permissions.update}`, `workspace.permissions.view`.
  - Events: `event.create`, `event.view`, `event.update`, `event.archive`, `event.restore`, `event.delete`, `event.settings.manage`, `event.members.manage`, `event.activity.view`.
  - Activity: `activity.view`.
- `WORKSPACE_PERMISSIONS` and `EVENT_PERMISSIONS` are derived sets of catalog keys that encode scope eligibility. They are consumed by the runtime scope-aware permission-set validator (task 04) to enforce cross-scope rejection: a role with `scope = 'event'` cannot receive workspace administration, member management, or role management keys; a role with `scope = 'workspace'` may include any catalog key.
- System workspace roles seeded by `seedSystemRoles(db)` (`scope = 'workspace'`, `is_system = true`, `workspace_id = null`, `key` not null): `owner`, `admin`, `event_creator`, `guestlist_manager`, `checkin_staff`, `viewer`.
- System event roles seeded by `seedSystemRoles(db)` (`scope = 'event'`, `is_system = true`, `workspace_id = null`, `key` not null): `event_manager`, `guestlist_manager`, `checkin_staff`, `viewer`.
- Permission arrays on each system role match spec §Permission catalog exactly:
  - `owner` carries every key in the catalog.
  - `admin` carries every key except the workspace role mutation keys (`workspace.roles.{create,update,delete,restore,permissions.update}`).
  - `event_creator` carries `workspace.view`, `event.create`.
  - `guestlist_manager` (workspace), `checkin_staff` (workspace), `viewer` (workspace) each carry only `workspace.view`.
  - `event_manager` (event) carries `event.view`, `event.update`, `event.archive`, `event.restore`, `event.delete`, `event.settings.manage`, `event.members.manage`, `event.activity.view`.
  - `guestlist_manager` (event) carries `event.view`, `event.activity.view`.
  - `checkin_staff` (event) carries `event.view`.
  - `viewer` (event) carries `event.view`, `event.activity.view`.
- `seedSystemRoles(db)` and `seedSystemData(db)` accept `db: DbOrTx` so they can run inside a caller-provided transaction.
- `seedSystemRoles(db)` is idempotent: upserts keyed on `(scope, key)` where `is_system = true`. Re-running is a no-op (no row inserts, no permission diffs).
- `seedSystemData(db)` runs all idempotent system seeders (currently only `seedSystemRoles`). Future system seeders compose here.
- Owner role resolution everywhere downstream uses the tuple `(key = 'owner', scope = 'workspace', is_system = true)` — never a hardcoded UUID (per spec §Data Model Changes).
- Seeder modules contain no `process.env` reads, no GraphQL imports, no domain orchestration. They are leaf modules under `src/db/`.
- No `src/db/seeds/{development,test,production}.ts` files are introduced in 0001.

## Out of scope

- Custom role CRUD and role-permission updates (task 06).
- The runtime scope-aware permission-set validator used by `createRole` / `updateRolePermissions` — lives at `apps/api/src/modules/workspaces/roles/permissions.ts` (task 04). Do not put runtime permission helper logic in `src/db/seeders`.
- Environment-specific seed compositions (`src/db/seeds/{development,test,production}.ts`).
- GraphQL `permissionCatalog` and `roles` queries (task 06).
- 0002 files/media and 0004 dashboard implementation (`react-hook-form` + `zodResolver` wiring, `@runsheet/ui` primitive usage including `EmptyState`, `Field`, `Spinner`).

## Acceptance criteria

- [ ] `src/db/seeders/permissions.ts` exports `WORKSPACE_PERMISSIONS`, `EVENT_PERMISSIONS`, and `PERMISSION_CATALOG`. Every key listed in spec §Permission catalog is present with `{ key, label, description, category }` and the spec-listed categories.
- [ ] `src/db/seeders/roles.ts` exports `SYSTEM_WORKSPACE_ROLES`, `SYSTEM_EVENT_ROLES`, and an idempotent `seedSystemRoles(db)` that inserts six system workspace roles and four system event roles with the exact permission arrays from spec §Permission catalog.
- [ ] `src/db/seeders/index.ts` exports `seedSystemData(db)` and composes the system seeders.
- [ ] Re-running `seedSystemData(db)` against a database that already contains the seeded rows changes nothing.
- [ ] Owner role is resolvable via `(key = 'owner', scope = 'workspace', is_system = true)`. No code hardcodes a UUID for any system role.
- [ ] The permission storage shape used by the seeders matches the storage shape established in task 01 (JSONB array on `roles.permissions`).
- [ ] No `src/db/seeds/{development,test,production}.ts` files are created in 0001.
- [ ] Runtime permission-set validation does not live in `src/db/seeders`.
- [ ] If no seed script exists in the repo, the smallest conventional wiring is added to invoke `seedSystemData(db)`. No Drizzle SQL seed migration is introduced unless the repo already uses that pattern.
- [ ] Implementation remains within this task's scope and does not implement later tasks.
- [ ] Existing project conventions are followed over suggested paths when they differ.
- [ ] Targeted tests for this task are added or explicitly deferred with a reason.

## Test expectations

- Integration (`*.integration.test.ts`, using the shared DB helper with `TEST_DATABASE_URL`):
  - After running `seedSystemData(db)`, six system workspace roles and four system event roles exist with the exact permission arrays from spec §Permission catalog.
  - System roles have `workspaceId = null` and `isSystem = true`.
  - Owner is resolvable by `(key = 'owner', scope = 'workspace', is_system = true)`; the row's `permissions` contains every catalog key.
  - Admin's `permissions` excludes `workspace.roles.{create,update,delete,restore,permissions.update}` and includes everything else.
  - Re-running `seedSystemData(db)` against an already-seeded database is a no-op (no inserts, no permission diffs, no unnecessary row updates).
  - Re-running after a row has drifted (a system role's `permissions` mutated out-of-band) repairs it to canonical values.
  - Repeated runs do not create duplicates.
- Unit (no DB):
  - No unit tests are required for static constants unless behavior is derived or non-trivial.
  - Do not duplicate the full permission catalog in tests just to assert constants equal a mirrored list.
  - Small derived-logic unit tests are acceptable when they verify real transformation or filtering, such as:
    - `EVENT_PERMISSIONS` excludes non-event-eligible keys (workspace administration, `event.create`, `activity.view`).
    - admin permissions are derived as all catalog permissions except the workspace role mutation keys.

Testing principle for this task:
Do not add tests that only mirror static constants. Unit tests should cover behavior, derived logic, edge cases, security-sensitive code, or regressions. Static seed/catalog data is reviewed against the spec and exercised through the seeder integration tests.

## Dependencies on earlier tasks

- 01. Database schema and migrations — provides the `roles` table with JSONB `permissions` column and the seed indexes keyed on `(scope, key) where is_system = true`. Also provides the `DbOrTx` typing under `src/db/types.ts` used by `seedSystemRoles(db)` and `seedSystemData(db)`.
