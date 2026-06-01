# 01. Database schema and migrations

## Goal

Land every new table required by [docs/specs/0001-core-foundation.md](../../specs/0001-core-foundation.md) §Data Model Changes (`workspaces`, `roles`, `workspace_memberships`, `workspace_invitations`, `events`, `event_dates`, `event_memberships`, `activity_log`) as Drizzle schema modules, re-export them from `apps/api/src/db/schema/index.ts`, and ship a single generated migration that applies cleanly against a fresh database. No domain logic, no repositories, no resolvers, no seeds.

## Context

This is the foundation layer for spec 0001. Every subsequent ticket (seeds, repositories, helpers, SDL, resolvers, activity wiring, tests) depends on the tables, columns, foreign keys, defaults, denormalized fields, and indexes defined here.

Sources of truth, cited by section name:

- [docs/specs/0001-core-foundation.md](../../specs/0001-core-foundation.md) §Data Model Changes (the per-table schemas), §Relationships and Ownership Rules (FK integrity), §Validation Rules (where DB defaults / nullability are implied).
- [docs/ai/CONVENTIONS.md](../../ai/CONVENTIONS.md) §Data Model Naming, §Soft-Delete Conventions, §Workspace_id Denormalization, §Token and Code Conventions.
- [docs/ai/AGENTS.md](../../ai/AGENTS.md) §Do Not Invent, §MVP Limits (custom workspace + event roles live in the generic `roles` table and use the same JSONB `permissions` array).
- [AGENTS.md](../../../AGENTS.md) §1 (generated files outside `src/`, never edited by hand), §7 (Drizzle tables in `src/db/schema/` re-exported from `index.ts`).

Domain context: [docs/domains/workspaces.md](../../domains/workspaces.md), [docs/domains/users-roles-and-permissions.md](../../domains/users-roles-and-permissions.md), [docs/domains/events.md](../../domains/events.md), [docs/domains/activity.md](../../domains/activity.md).

`docs/specs/0001-core-foundation.md` is the source of truth. If this task file and the spec diverge, follow the spec and update this task file in a separate documentation correction.

## Files likely touched

Likely paths, to be adapted to existing repo conventions:

- `apps/api/src/db/schema/workspaces.ts` — `workspaces` table.
- `apps/api/src/db/schema/roles.ts` — `roles` table (generic, `scope ∈ {workspace, event}`, `is_system`, JSONB `permissions`).
- `apps/api/src/db/schema/workspace-memberships.ts` — `workspace_memberships` table.
- `apps/api/src/db/schema/workspace-invitations.ts` — `workspace_invitations` table.
- `apps/api/src/db/schema/events.ts` — `events` table.
- `apps/api/src/db/schema/event-dates.ts` — `event_dates` table (time windows with `starts_at`/`ends_at`).
- `apps/api/src/db/schema/event-memberships.ts` — `event_memberships` table (`event_id` required).
- `apps/api/src/db/schema/activity-log.ts` — `activity_log` append-only table.
- `apps/api/src/db/schema/index.ts` — re-export every new module per AGENTS.md §7.
- `apps/api/src/db/migrations/<NNNN>_<name>.sql` (+ `meta/`) — Drizzle-generated migration produced by `pnpm db:generate`. Match the existing migration naming/format already present under `apps/api/src/db/migrations/`.

If the repo has an existing module/repository/config/test naming convention, follow the existing convention over the suggested path.

## Required behavior

- Mirror spec §Data Model Changes exactly: column names (snake_case per CONVENTIONS §Data Model Naming), types, nullability, defaults, FK targets, denormalized `workspace_id` columns on `event_dates`, `event_memberships`, and `activity_log` per CONVENTIONS §Workspace_id Denormalization.
- `roles.permissions` is `jsonb not null default '[]'::jsonb` per spec §Data Model Changes and AGENTS §MVP Limits. No separate permissions table.
- `is_system`, `scope`, `key`, `deleted_at` columns on `roles` follow the spec's scope invariants. Indexes:
  - unique `(scope, key)` where `is_system = true`.
  - unique `(workspace_id, scope, lower(name))` where `is_system = false AND deleted_at IS NULL`.
  - index `(workspace_id, scope)`.
  - index `(scope, is_system)`.
- `workspace_memberships`: partial unique on `(workspace_id, user_id)` where `status <> 'removed'`; supporting indexes on `(workspace_id, status)`, `(user_id)`, `(role_id)`.
- `workspace_invitations`: unique on `(token_hash)`; index on `(workspace_id, email)`; index on `(role_id)`.
- `events`: indexes `(workspace_id, status, deleted_at)` and `(workspace_id, deleted_at)`. Stored `status` text column allowing `draft`, `active`, `archived` (CONVENTIONS §Event Lifecycle Conventions; implementation may use a text column with application-level validation or a DB enum, following existing project convention).
- `event_dates`: indexes `(event_id, starts_at, name)` and `(workspace_id, event_id)`. Both `starts_at` and `ends_at` are `timestamptz not null`.
- `event_memberships`: unique `(workspace_membership_id, event_id, role_id)`; supporting indexes `(workspace_id, event_id)`, `(workspace_membership_id)`, `(role_id)`. No `deleted_at` column.
- `activity_log`: indexes `(workspace_id, created_at desc)`, `(event_id, created_at desc) where event_id is not null`, `(target_type, target_id, created_at desc)`. Append-only — no `updated_at`.
- Foreign-key columns follow spec's naming: `workspace_id`, `event_id`, `user_id`, `role_id`, `actor_user_id` for entities; `invited_by`, `accepted_by`, `created_by`, `updated_by` for relationship-role user FKs.
- Delete markers use `deleted_at` (events and roles) per spec; both per CONVENTIONS §Soft-Delete Conventions.
- The generated migration must be a single Drizzle migration covering all new tables (spec §Rollout / Migration Notes). Do not split into multiple migrations.
- No domain logic, no repositories, no resolvers, no seeds in this ticket.
- No `process.env` reads in schema modules (AGENTS.md §1).

## Out of scope

- Seeding system workspace + system event roles and the permission catalog (task 02).
- Repositories (task 03).
- Permission helpers / guards / loaders (task 04).
- GraphQL SDL and codegen (task 05).
- Any resolver, mapper, or module file under `apps/api/src/modules/...` (tasks 06–08).
- Activity writer helper (task 09).
- 0002 files/media and 0004 dashboard implementation (`react-hook-form` + `zodResolver` wiring, `@runsheet/ui` primitive usage including `EmptyState`, `Field`, `Spinner`).

## Acceptance criteria

- [ ] All eight tables exist in `apps/api/src/db/schema/` as separate modules and are re-exported from `apps/api/src/db/schema/index.ts`.
- [ ] Column names, types, nullability, defaults, FK targets, and denormalized `workspace_id` columns match spec §Data Model Changes exactly.
- [ ] Every unique / partial-unique / functional index listed under "Required behavior" exists in the migration.
- [ ] `roles.permissions` is JSONB with a default empty array; no separate permissions table is introduced.
- [ ] A single Drizzle migration is committed under `apps/api/src/db/migrations/` and `pnpm db:migrate` applies it cleanly against a fresh database.
- [ ] Schema modules contain no domain logic, no `process.env` reads, no resolver/repo imports.
- [ ] Implementation remains within this task's scope and does not implement later tasks.
- [ ] Existing project conventions are followed over suggested paths when they differ.
- [ ] Targeted tests for this task are added or explicitly deferred with a reason.

## Test expectations

- Add migration/schema tests only if the repo already has a pattern for this; do not create static schema-assertion coverage just for coverage percentage.
- At minimum: confirm the generated migration applies cleanly against a fresh test database using the existing migration command (`pnpm db:migrate`, scoped to the test DB via `TEST_DATABASE_URL`). If preferred, demonstrate this in a co-located integration test under `apps/api/src/db/**` that opens a connection, runs the migration, and verifies presence of the new tables via `information_schema`.
- Do not introduce a new testing framework just for schema assertions.

## Dependencies on earlier tasks

- None.
