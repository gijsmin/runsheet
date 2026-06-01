# 03. Repository layer

> **Superseded by [docs/dev/api-architecture.md](../../dev/api-architecture.md) on 2026-05-12.** Repositories are now factories over `DbClient` aggregated through `apps/api/src/db/repositories/index.ts`; application code reaches them via `ctx.repos.<domain>.<method>(args)`. Kept here for historical context.

## Goal

Land one repository module per new table from task 01, providing only data-access functions per AGENTS.md §7. First parameter is `DbOrTx` (the existing type at `apps/api/src/db/types.ts`). No business normalization (token hashing, slug generation, email normalization, permission decisions) inside repos — those live in higher layers. Repos may express database-level comparisons their indexes require (lowercased uniqueness checks) when inputs are pre-normalized by callers.

## Context

Repos are the only data-access layer used by resolvers (tasks 06–08) and helpers (task 04). Keeping them dumb keeps test isolation, transactional correctness, and the no-service-layer rule (AGENTS.md §1) intact. The `activityLogRepo.insert` shipped here is what tasks 06–08 call inline until task 09 introduces the shared writer helper.

Sources of truth, cited by section name:

- [docs/specs/0001-core-foundation.md](../../specs/0001-core-foundation.md) §Data Model Changes (column / index shapes the repos must respect), §Validation Rules and §Permission Rules (which lookups resolvers will need — used here to derive the function list).
- [AGENTS.md](../../../AGENTS.md) §7 (repositories live in `src/db/repositories/<entity>.repo.ts`; first parameter is `DbOrTx`; data-access only; no `process.env`), §1 (no service / use-case / facade layer), §8 (email normalization is `apps/api/src/modules/auth/helpers/email.ts` `normalizeEmail` — repos do not normalize).
- [docs/ai/CONVENTIONS.md](../../ai/CONVENTIONS.md) §Soft-Delete Conventions (soft-deleted rows are excluded from default queries), §Workspace_id Denormalization (queries respect the denormalized `workspace_id`).

Domain context: [docs/domains/workspaces.md](../../domains/workspaces.md), [docs/domains/events.md](../../domains/events.md).

`docs/specs/0001-core-foundation.md` is the source of truth. If this task file and the spec diverge, follow the spec and update this task file in a separate documentation correction.

## Files likely touched

Likely paths, to be adapted to existing repo conventions:

- `apps/api/src/db/repositories/workspaces.repo.ts`
- `apps/api/src/db/repositories/roles.repo.ts`
- `apps/api/src/db/repositories/workspace-memberships.repo.ts`
- `apps/api/src/db/repositories/workspace-invitations.repo.ts`
- `apps/api/src/db/repositories/events.repo.ts`
- `apps/api/src/db/repositories/event-dates.repo.ts`
- `apps/api/src/db/repositories/event-memberships.repo.ts`
- `apps/api/src/db/repositories/activity-log.repo.ts`
- Co-located test files under `apps/api/src/db/repositories/`: `*.test.ts` for pure helper coverage, `*.integration.test.ts` for DB-backed query semantics.

If the repo has an existing module/repository/config/test naming convention, follow the existing convention over the suggested path.

**DB client/provider naming note.** The desired long-term name for the Drizzle client module is `apps/api/src/db/client.ts`. The current repo has [apps/api/src/db/provider.ts](../../../apps/api/src/db/provider.ts) playing that role. Repositories in this task accept `db: DbOrTx` (from [apps/api/src/db/types.ts](../../../apps/api/src/db/types.ts)) and do not import the client module directly, so this naming question does not block task 03. The implementer should either (a) keep `provider.ts` as a compatibility wrapper around a new `client.ts`, or (b) perform a small, explicit DB naming cleanup as part of this task if the change is low-risk. Do not assume both `client.ts` and `provider.ts` are canonical long-term — the long-term target is `client.ts`.

## Required behavior

- Every repo function accepts `db: DbOrTx` as the first parameter (existing type at `apps/api/src/db/types.ts`).
- No `process.env`, no domain logic, no token hashing, no slug generation, no email normalization, no permission decisions inside repos. The repo may compare a `lower(name)` index when the caller already passed a normalized input.
- Default-query semantics:
  - Deleted rows (`deleted_at IS NOT NULL` on `roles` and `events`) are excluded from default listings (CONVENTIONS §Soft-Delete Conventions). Explicit "include deleted" variants may exist where the spec needs them (e.g. `roles` query supports `includeDeleted`).
  - Queries scoped to a workspace respect the denormalized `workspace_id` per CONVENTIONS §Workspace_id Denormalization.
- Required function groups (non-exhaustive; resolver tickets may surface anything missing):
  - `workspaces.repo`: `create`, `findById`, `findBySlug`, `update`.
  - `roles.repo`: `findByScopeAndKey` (system roles), `findById`, `listVisibleToWorkspace(workspaceId, { scope?, includeDeleted? })`, `createCustom`, `updateCustom` (name/description), `setDeletedAt`, `clearDeletedAt`, `updatePermissions` (replaces the JSONB array), `findActiveByNameInWorkspaceAndScope(workspaceId, scope, normalizedName)`.
  - `workspace-memberships.repo`: `create`, `findActiveByUserAndWorkspace`, `findByIdActive`, `updateRole`, `markRemoved`, `countActiveOwners(workspaceId, ownerRoleId)`, `existsActiveByEmailInWorkspace`.
  - `workspace-invitations.repo`: `create`, `findActiveByEmail(workspaceId, normalizedEmail)`, `findByTokenHash`, `markRevoked(reason)`, `markAccepted(acceptedAt, acceptedByUserId)`, `listForWorkspace(workspaceId, { includeAccepted?, includeRevoked? })`.
  - `events.repo`: `create`, `findById`, `listForWorkspace(workspaceId, { filter })`, `updateFields`, `setStatus`, `setDeletedAt`.
  - `event-dates.repo`: `create`, `update`, `delete`, `listForEvent(eventId)`, `existsOverlap(eventId, range, excludeId?)`, `countForEvent(eventId)`.
  - `event-memberships.repo`: `create`, `delete`, `listByFilter({ eventId?, workspaceMembershipId? })`, `existsByMembershipEventRole(workspaceMembershipId, eventId, roleId)`, `removeAllForMembership(workspaceMembershipId)` (used by member-removal cascade in task 06).
  - `activity-log.repo`: `insert`. Simple append-only insert with `{ workspaceId, eventId?, actorType, actorUserId?, actorLabel?, type, summary, targetType, targetId, metadata }`.
- Sort ordering matches spec where it's specified (e.g. `event_dates` listings sort by `(starts_at, name)` per spec §Data Model Changes).
- Functions that need to operate inside an outer transaction must accept the caller-provided `DbOrTx` and never start their own top-level connection.

## Out of scope

- Permission unions, last-owner / Owner-target protection, role-delete guards, permission-set validation (task 04).
- Slug generation (task 06 helper).
- Token hashing / token generation (task 07 helper).
- Email normalization (already lives in `apps/api/src/modules/auth/helpers/email.ts`; callers normalize before passing into repos).
- Resolver orchestration and activity-log writing (tasks 06–09).
- 0002 files/media and 0004 dashboard implementation (`react-hook-form` + `zodResolver` wiring, `@runsheet/ui` primitive usage including `EmptyState`, `Field`, `Spinner`).

## Acceptance criteria

- [ ] Eight repository modules exist under `apps/api/src/db/repositories/`, each exporting the function groups listed above (non-exhaustive — resolver tickets may add functions).
- [ ] Every function accepts `db: DbOrTx` as its first parameter.
- [ ] No `process.env` reads, no domain orchestration, no token hashing, no slug generation, no email normalization inside any repo file.
- [ ] Default queries exclude deleted rows; explicit `includeDeleted` variants exist where spec 0001 needs them.
- [ ] Repos never import from `apps/api/src/modules/...` or `apps/api/src/app/...` (AGENTS.md §4: `db/` never imports from `modules/` or `app/`).
- [ ] Sort orders match spec where specified (e.g. `event_dates` sorted by `(starts_at, name)`).
- [ ] Implementation remains within this task's scope and does not implement later tasks.
- [ ] Existing project conventions are followed over suggested paths when they differ.
- [ ] Targeted tests for this task are added or explicitly deferred with a reason.

## Test expectations

Repository tests are selective. Repositories are dumb data-access wrappers, so do not test every basic CRUD function just because it exists. Test only query semantics and invariants that are meaningful to the product or easy to regress.

Integration tests use the shared harness at `apps/api/test/helpers/repository-db.ts` (`describeRepository` / `describeSeededRepository`) so `TEST_DATABASE_URL` setup/skips are centralized and each test file is ~5 lines of setup, not ~30.

High-value coverage expected:

- `roles.repo`:
  - `listVisibleToWorkspace` includes system roles and the workspace's custom roles, excludes other workspaces' custom roles, and excludes deleted custom roles unless `includeDeleted` is set.
  - `findActiveByNameInWorkspaceAndScope` is case-insensitive via `lower(name)` and excludes deleted rows.
  - custom-only mutation helpers (`updateCustom`, `setDeletedAt`, `clearDeletedAt`) cannot mutate system roles.
- `workspace-memberships.repo`:
  - active lookups exclude `status = 'removed'`.
  - `countActiveOwners` counts only active Owner memberships.
  - `existsActiveByEmailInWorkspace` returns false after membership removal.
- `workspace-invitations.repo`:
  - `findActiveByEmail` excludes accepted, revoked, and expired invitations.
  - duplicate `token_hash` is rejected by the DB unique index.
  - `listForWorkspace` excludes accepted/revoked rows by default and includes them only when flags are set.
- `events.repo`:
  - default event listings exclude deleted rows; `includeDeleted` includes them.
  - status filtering works when supplied.
- `event-dates.repo`:
  - overlap detection uses half-open `[starts_at, ends_at)` semantics.
  - touching boundaries do not overlap.
  - `excludeId` allows self-update.
  - listing order follows `(starts_at, name)`.
- `event-memberships.repo`:
  - duplicate `(workspace_membership_id, event_id, role_id)` is rejected by the DB unique index.
  - `listByFilter({})` returns an empty array as a safety behavior.
  - `removeAllForMembership` removes only that membership's event memberships and returns the count.
- `workspaces.repo` and `activity-log.repo`:
  - no dedicated test files. Both are direct one-table wrappers. Workspace slug behavior is task 06; activity redaction/canonical activity behavior is task 09.

Low-value tests to avoid:

- basic `create` / `findById` / `update` roundtrips for one-table wrappers
- UUID shape checks
- timestamp instance checks
- tests that only verify Drizzle/Postgres behavior
- tests that duplicate static constants or schema defaults already covered by migrations

## Testing principle

Do not test repository functions merely because they exist. Test filters, delete behavior, safety guards, uniqueness constraints, date-overlap semantics, and other behavior that could realistically regress. Basic ORM roundtrips are not useful coverage for this task.

If a repository function is a direct one-table insert/select/update/delete wrapper with no filtering, safety predicate, derived behavior, or product-specific invariant, it does not need a dedicated repository test.

## Dependencies on earlier tasks

- 01. Database schema and migrations — provides the tables, indexes, and column types these repos query and mutate.
