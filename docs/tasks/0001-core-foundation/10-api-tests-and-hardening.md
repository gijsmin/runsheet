# 10. API tests and hardening

> **Partially superseded by [docs/dev/api-architecture.md](../../dev/api-architecture.md) on 2026-05-12** for the testing conventions section. `RepositoryTestContext` and `TestApp` now expose `repos: Repositories` alongside raw `Db`; repo tests call `ctx.repos.<x>.<method>(args)`.

## Goal

Close cross-cutting coverage gaps left by tasks 01–09 and run the final hardening checklist per AGENTS.md §14. Land the spec §Test Plan items that span multiple resolver tickets (stacked-roles authorization, custom event role end-to-end, activity verification across every mutation, security / redaction, concurrency-sensitive paths). Confirm the existing `pnpm` scripts (`typecheck`, `codegen`, `test`, `lint`, `db:generate`, `db:migrate`, `dev:api`) all pass against the final state.

This ticket **does not replace** the targeted tests expected in tasks 01–09. It fills coverage gaps, adds cross-cutting tests, and verifies that the surface meets the hardening requirements that have always been required by the project — it does not invent new hardening requirements.

## Context

Spec §Test Plan enumerates many tests that cross resolver boundaries (e.g. "A member with the Viewer workspace role + `event_manager` event membership for event X and a `viewer` event membership for event Y can manage X and view Y") or live above any single resolver ticket (e.g. introspection off in production, no logging of GraphQL variables). Those land here.

Sources of truth, cited by section name:

- [docs/specs/0001-core-foundation.md](../../specs/0001-core-foundation.md) §Test Plan (Unit, Integration, Stacked-roles authorization tests, Custom event role tests, Activity, Manual verification), §Transport hardening (e.g. introspection off in production, body limit, CORS allow-list).
- [AGENTS.md](../../../AGENTS.md) §1 (non-negotiables), §11 (never log GraphQL variables, tokens, cookies, hashes), §13 (co-located API tests and shared test support), §14 (review checklist).

`docs/specs/0001-core-foundation.md` is the source of truth. If this task file and the spec diverge, follow the spec and update this task file in a separate documentation correction.

## Files likely touched

Likely paths, to be adapted to existing repo conventions:

- `apps/api/src/modules/workspaces/**` — additional co-located integration tests for cross-cutting workspace + role + invitation + member flows.
- `apps/api/src/modules/events/**` — additional co-located integration tests for events + event dates + event memberships.
- `apps/api/src/core/permissions/stacked-roles.integration.test.ts` (or the closest source owner) — the full stacked-roles authorization matrix.
- `apps/api/src/core/activity/activity-hardening.integration.test.ts` (or the closest source owner) — cross-cutting verification that activity rows contain no leaked secrets.
- `apps/api/src/app/config.integration.test.ts` and related app-owned integration tests — introspection-off-in-production, CORS, body limit, log redaction.
- `apps/api/test/helpers/` — augmentations to the existing `app.ts` / `db.ts` harness as needed; reuse rather than replace.

If the repo has an existing module/repository/config/test naming convention, follow the existing convention over the suggested path.

## Required behavior

- **Cross-cutting test coverage** (covered by this ticket because spans multiple tasks):
  - **Stacked-roles authorization** (spec §Test Plan "Stacked-roles authorization tests"):
    - Owner workspace role grants operational permissions on every event in the workspace without any event memberships.
    - Admin workspace role grants operational permissions on every event in the workspace without any event memberships.
    - A workspace member with the `event_creator` workspace role can create events; after creating event X, they cannot view existing events until granted an event membership for each event they should see.
    - A workspace member with the Viewer workspace role and no event memberships cannot view any event.
    - A member with the Viewer workspace role plus an `event_manager` event membership for event X can manage event X but cannot see event Y.
    - A member with the Viewer workspace role plus an `event_manager` event membership for event X and a `viewer` event membership for event Y can manage X and view Y.
    - A member holds multiple distinct event roles (different `role_id`) for the same event and the union of their permissions applies.
    - `grantEventMembership` rejection paths (missing `eventId`, `scope = 'workspace'` role, inactive workspace membership, cross-workspace event, deleted event, duplicate per the unique triple).
    - `revokeEventMembership` removes the row and writes `event.membership_revoked`.
  - **Custom event role tests** (spec §Test Plan "Custom event role tests"): every bullet.
  - **Activity verification (cross-cutting):** every spec-0001 mutation writes the canonical row with no leaked tokens / hashes / URLs; `event.deleted` records prior status; `event.date_created` metadata shape includes `starts_at`, `ends_at`, `name`, `is_show_day`; role CRUD activity types include `scope` in metadata.
  - **Security / redaction (cross-cutting):**
    - No logging of GraphQL variables, tokens, cookies, hashes (AGENTS.md §11). Verify by intercepting log output during representative mutations (login, invite, accept, role CRUD).
    - Raw invitation tokens absent from all production GraphQL payloads, even when `EXPOSE_INVITATION_LINK_IN_PAYLOAD === true` is set in a `NODE_ENV === 'production'` boot.
    - `inviteLink` only present when both `EXPOSE_INVITATION_LINK_IN_PAYLOAD === true` and `NODE_ENV !== 'production'`.
    - Introspection off in production per spec §Transport hardening — verify against the production-config boot path.
    - CORS allow-list and body-limit (`BODY_LIMIT_BYTES`) per spec §Transport hardening — verify the existing config is honored.
  - **Concurrency-sensitive paths** flagged in tasks 06–08:
    - Last-owner protection holds under concurrent role-change / removal.
    - Slug uniqueness handles concurrent collisions.
    - Invitation accept is idempotency-safe / double-submit safe.
    - Custom role name uniqueness (per workspace + scope, case-insensitive) handles concurrent create + restore conflicts.
    - `grantEventMembership` duplicate rejected by the unique `(workspace_membership_id, event_id, role_id)` constraint under concurrent grant attempts.

- **Manual verification** (commands confirmed against the live `package.json` during the task-01 / task-03 / task-06 work — they are the existing project scripts listed in AGENTS.md §2 and confirmed in the root `package.json`):
  - `pnpm typecheck` — runs `gql.tada check` then `tsc --noEmit`. Passes.
  - `pnpm codegen` — regenerates `apps/api/generated/schema.graphql`, `@generated/resolvers`, `@generated/type-defs`, and (per AGENTS.md §9) `apps/dashboard/graphql-env.d.ts`. Passes.
  - `pnpm test` — full suite passes.
  - `pnpm lint` — passes.
  - `pnpm db:generate` against a fresh DB containing the committed migrations should not produce additional unexpected migration changes.
  - `pnpm db:migrate` applies the committed migrations cleanly to a fresh test DB.
  - `pnpm dev:api` boots without errors.
  - If any of these scripts changed name or behavior between planning and final implementation, this task uses the closest available command and documents the change in the PR.

- **Hardening checklist (AGENTS.md §14):**
  - Generated files updated when schema or operations changed (task 05 owns regeneration; this task verifies the committed artifacts match the current source).
  - No generated files edited manually.
  - No service / use-case / facade layer added (confirmed by reading the resolver files from tasks 06–08).
  - No secrets / GraphQL variables / tokens / cookies / hashes logged.
  - Imports and module boundaries respected (`@/*` cross-folder, relative siblings; module internals not re-exported).
  - Tests added or updated when behavior changed.

- **No new project conventions introduced.** This ticket verifies existing requirements; it does not add hardening requirements that the project didn't already require. Where the existing API or AGENTS.md is silent on a hardening detail, this ticket flags it for a separate decision rather than picking one.

## Out of scope

- Implementing behavior that should land in tasks 01–09 (this ticket is hardening + gap-fill only).
- Dashboard tests or work (deferred to 0004 task docs).
- Email transport.
- 0002 files/media and 0004 dashboard implementation (`react-hook-form` + `zodResolver` wiring, `@runsheet/ui` primitive usage including `EmptyState`, `Field`, `Spinner`).

## Acceptance criteria

- [ ] Every bullet under spec §Test Plan "Stacked-roles authorization tests" has a passing test.
- [ ] Every bullet under spec §Test Plan "Custom event role tests" has a passing test.
- [ ] Every bullet under spec §Test Plan "Activity" has a passing test or is covered by tests in tasks 06–08 / 09; this ticket adds the cross-cutting verification that no mutation across the whole surface leaks secrets in activity metadata.
- [ ] No logging of GraphQL variables, tokens, cookies, or hashes anywhere in the request path is observed under the representative mutation sweep.
- [ ] Raw invitation tokens absent from production GraphQL payloads under the production-boot test, regardless of `EXPOSE_INVITATION_LINK_IN_PAYLOAD`.
- [ ] Introspection off in production verified against the production-config boot path (existing requirement per spec §Transport hardening).
- [ ] Concurrency-sensitive paths from tasks 06–08 are exercised under contention (best-effort using the harness's transaction-conflict / retry mechanisms).
- [ ] `pnpm typecheck`, `pnpm codegen`, `pnpm test`, `pnpm lint` all pass. `pnpm db:migrate` applies cleanly to a fresh test DB. `pnpm db:generate` against the post-migration state produces no unexpected new migration changes. `pnpm dev:api` boots.
- [ ] AGENTS.md §14 review checklist confirmed: generated files updated, no manual edits, no service/use-case/facade layer added, no secrets / GraphQL variables / tokens / cookies / hashes logged, imports / module boundaries respected, tests added or updated.
- [ ] Implementation remains within this task's scope and does not implement later tasks.
- [ ] Existing project conventions are followed over suggested paths when they differ.
- [ ] Coverage gaps from earlier tasks are closed or explicitly documented.

## Test expectations

This ticket primarily adds tests rather than introducing new code. Product tests are co-located under `apps/api/src/**` per AGENTS.md §13. DB-dependent tests use `*.integration.test.ts` and shared helpers for `TEST_DATABASE_URL` setup/skips.

Specific additions (in addition to passing the targeted tests from 01–09):

- The full stacked-roles authorization matrix from spec §Test Plan in a dedicated cross-cutting integration suite.
- The full custom event role suite from spec §Test Plan.
- A cross-cutting activity sweep test that runs each spec-0001 mutation once and asserts: exactly one activity row of the canonical type was written; metadata satisfies the spec shape; metadata contains no string matching the secret denylist (tokens, hashes, password fields, storage keys, raw URLs).
- A log-redaction test that runs representative mutations (register, login, invite, accept, role CRUD) and asserts no log line contains a known secret value (token, password, hash) — implemented by capturing the pino transport during the test and grepping the captured payloads.
- A production-boot test (using `NODE_ENV=production` with a valid `TOKEN_SECRET`) that confirms introspection is off and that an invite response does NOT include raw invitation tokens.

If a concurrency assertion is not feasible with the existing harness, document the limitation in the PR and confirm the equivalent invariant via integration-level assertions (e.g. relying on Postgres unique constraints for the duplicate cases). Do not introduce a new test framework.

## Dependencies on earlier tasks

- 01. Database schema and migrations — tables / indexes that integration tests exercise.
- 02. Seed roles and permissions — system roles used in stacked-roles tests.
- 03. Repository layer — repos used by tests.
- 04. Permission helpers, guards, and loaders — guards and union helper exercised by authorization tests.
- 05. GraphQL SDL — types and operations exercised by `app.inject`-style tests.
- 06. Workspace, role, and member-management resolvers — call sites exercised by cross-cutting tests.
- 07. Invitation resolvers — call sites exercised by invite/accept/revoke tests and production-payload tests.
- 08. Event, event-date, and event-membership resolvers — call sites exercised by stacked-roles and custom event role tests.
- 09. Activity log integration — every mutation must have its canonical row in place before the cross-cutting activity sweep test passes.
