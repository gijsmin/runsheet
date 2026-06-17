# Validation: 0001 - Core Foundation

Source spec: `./docs/specs/0001-core-foundation.md`
Task dir: `./docs/tasks/0001-core-foundation/` (10 tasks)

## Status

- Implementation status: **Complete**
- Confidence: **High**
- Risk level: **Low**

Verification evidence (run 2026-06-17 on this branch): `pnpm typecheck` PASS, `pnpm lint` PASS, `pnpm check:source-boundaries` PASS, unit tests PASS, `apps/api` integration PASS (569/569 across 62 files including `stacked-roles.integration.test.ts`, `seed-data/system/roles.integration.test.ts`, `workspaces/roles/resolvers.integration.test.ts`, events/invitations suites), `packages/database` integration PASS (74/74).

This is the most mature spec in the repo. The implementation matches the spec's intent and is, in several places, **hardened beyond** it (privilege-escalation guards, self-lockout protection). Every detected difference is either a deliberate later-spec evolution or documentation drift — **no implementation defects were found**.

## Scope reviewed

- Schema: `packages/database/src/schema/{workspaces,roles,workspace-memberships,workspace-invitations,events,event-dates,event-memberships,activity-log}.ts`; enums under `packages/database/src/enums`
- Repos: `packages/database/src/repositories/{permissions,event-dates,roles,events,...}.repo.ts`
- Permissions/roles: `apps/api/src/core/permissions/{permissions.constants.ts,roles.constants.ts,stacked-roles.integration.test.ts}`
- Guards/loaders/activity: `apps/api/src/core/graphql/{guards.ts,loaders/{events,viewer-permissions}.ts}`, `apps/api/src/core/activity/{record.ts,metadata.ts}`
- Members/roles: `apps/api/src/modules/workspaces/members/access.ts`, `apps/api/src/modules/workspaces/roles/{guards,permissions,assignability,mapper}.ts`
- Mutations: `apps/api/src/modules/workspaces/mutations/*`, `apps/api/src/modules/invitations/.../accept-workspace-invitation.ts`, `apps/api/src/modules/events/mutations/*` (incl. `create-event/setup-rows.ts`)
- Events helpers: `apps/api/src/modules/events/helpers/{permissions,event-permission-union,load-event-membership-permissions,assertions,schedule-state}.ts`, `memberships/grantability.ts`
- Seeds + tests: `apps/api/src/modules/seed-data/system/{roles.ts,roles.integration.test.ts}`, `packages/database/src/repositories/{role-assignments,events/slug}.integration.test.ts`

## Spec/task implementation matrix

| Spec item / task | Status | Evidence | Notes |
|---|---|---|---|
| Task: DB schema (workspaces, roles 2-scope/is_system/permissions JSONB, memberships, invitations, events, event_dates event_id required, event_memberships, activity_log) | Implemented | `packages/database/src/schema/*.ts` | All columns/indexes/CHECKs present (`roles_system_custom_shape_check`, `event_dates_window_check`, `*_event_grants_array_check`). Later columns added by other specs. |
| Task: System workspace+event role seed, idempotent on (scope,key) | Implemented | `seed-data/system/roles.ts:16-81`; `roles.constants.ts:119-232` | Seed now does drift-repair (upsert). Adds 5th event role `item_assigner` (later spec). See DIFF2/DIFF3. |
| Task: Workspace CRUD + creator→Owner bootstrap (no event membership) | Implemented | `mutations/create-workspace.ts:38-64` | Owner membership in same tx; also creates free billing row (later spec). No event membership (correct). |
| Task: Custom role CRUD gated by `workspace.roles.*`; soft-delete; scope validation | Implemented | `create/update/delete/restore-role.ts`, `update-role-permissions.ts`, `roles/permissions.ts` | All gated; soft-delete only; scope-aware `validatePermissionSet`. |
| Task: `resolveMembershipAccess` + workspace permission guards | Implemented | `members/access.ts:49-136` | Loader + repo paths both implemented. |
| Task: event-membership permission union check | Implemented | `events/helpers/*`; `permissions.repo.ts:99-267` | Union = workspace role ∪ event-membership roles, exactly per spec. |
| Task: Invitation flow (invite, revoke-and-resend, accept) | Implemented | `invite-workspace-member.ts:97-175`; accept helper:41-125 | Revoke-and-resend records `superseded_by_resend`; accept materializes event grants atomically under lock. |
| Task: Member mgmt (role change, remove, last-owner, owner-target, self-removal block, cascade) | Implemented | `update-workspace-member-role.ts`; `remove-workspace-member.ts:30,72-81` | Re-checked under lock; cascade via `removeAllForMembership`; self-removal + self-role-change blocked (extra hardening). |
| Task: Event CRUD + status transitions, delete-as-final | **Different** | `create-event.ts:98-109`; `activate/archive/restore/delete-event.ts` | `createEvent` now returns an **immediately-active** event with setup rows (not draft). See DIFF1 (spec outdated). Other transitions intact. |
| Task: Event dates window validation + per-status deletion rules | Implemented | `event-dates.repo.ts:145-165`; `update/remove-event-date.ts` | `endsAt>startsAt` (zod + DB CHECK); half-open overlap (touching OK); active-event last-date guard. |
| Task: Event memberships (grant, revoke), required event_id | Implemented | `grant/revoke-event-membership.ts`; schema `event_id NOT NULL` | Adds privilege-escalation + self-lockout guards (extra hardening). |
| Task: Activity logging via canonical types | Implemented | `core/activity/record.ts` (sole writer); module `activity.ts` files | Canonical types match; metadata safety via `assertSafeActivityMetadata`. |
| Task: Authorization tests across role combos | Implemented | `stacked-roles.integration.test.ts:56-435` | Admin workspace-wide, Viewer+event_manager scoping, multi-role union, event_creator no-auto-view, grant negatives. |
| AC: roles partial unique indexes (system on scope/key; custom on workspace/scope/lower(name)) | Implemented | `schema/roles.ts:44-49` | Both present exactly. |
| AC: roles scope invariants (system→ws null+key; custom→ws+no key) | Implemented | `schema/roles.ts:56-67` CHECK | DB-enforced. |
| AC: System roles immutable via API | Implemented | `delete-role.ts:15-17`; `update-role-permissions.ts:24-26`; repo `WHERE is_system=false`; test:221 | Guarded at resolver + SQL. |
| AC: Permission catalog keys/categories (event.activity.view in activity) | Implemented | `permissions.constants.ts:36-119` | All spec keys present; many later keys added. |
| AC: Owner=full catalog; Admin=catalog minus role-mutation keys | **Different** | `roles.constants.ts:14-31`; `roles.integration.test.ts:146-176` | Admin also excludes workspace.deactivate/restore + 3 billing keys (later specs). See DIFF4. |
| AC: Non-Owner system ws roles carry only workspace.view (+event.create) | **Different** | `roles.constants.ts:135-165` | Those roles now also carry `partner.*` keys (spec 0030). See DIFF5. |
| AC: ws_memberships partial unique (ws,user) where status<>removed; last-owner invariant | Implemented | `workspace-memberships.ts:50-52`; `members/last-owner.ts` | Counts active Owner-role memberships. |
| AC: Invitation token = 18-byte b64url (24ch), HMAC-SHA256 truncated 24, never raw | Implemented | `invitations/token.ts:7-19`; schema varchar(24); mapper strips hash | Exactly per spec. |
| AC: expires_at = invited_at + 14d; expired/revoked/accepted/email-mismatch rejected | Implemented | `invite-workspace-member.ts:33,88-90`; accept helper:23-39 | Distinct typed codes per reject path. |
| AC: createEvent requires timezone; active invariant ≥1 date | Implemented | `create-event.ts:36`; schema rejects `dates:[]` (`create-event.test.ts:73-77`); `activate-event.ts:29-31` | Invariant preserved via input validation. |
| AC: Derived schedule state UPCOMING/CURRENT/PAST, null for draft, CURRENT at boundaries | Implemented | `events/helpers/schedule-state.ts:10-26` | Matches boundary semantics. |
| AC: restoreRole clears deleted_at; rejects case-insensitive name conflict | **Partial** | `restore-role.ts:30-46` | Logic correct but **zero test coverage** (grep `restoreRole` in `*.test.ts` → none). Spec Test Plan requires it. See CQ2. |
| AC: deleteRole rejects when referenced; soft-delete only | Implemented | `roles/guards.ts:25-119`; `delete-role.ts:30-44`; test:292 | Also checks pending invitation event-grants (0008). |
| AC: updateRolePermissions rejects unknown/dup/cross-scope/empty-when-assigned | Implemented | `roles/permissions.ts:31-58`; test:332 | `hasAssignments` computed under lock. |
| AC: Activity append-only; no tokens/hashes/URLs; same-tx writes | Implemented | `core/activity/{record,metadata}.ts` | Recursive key-pattern blocklist. |
| AC: workspaceInvitations never exposes token_hash/raw; derived status | Implemented | `invitations/mapper.ts:10,46`; no token field on type | Query gated by `workspace.members.view`. |
| AC: Cross-scope role-FK guards (3 sites) | Implemented | `invite-workspace-member.ts:220-237`; `update-workspace-member-role.ts:34-48`; `grantability.ts:33-50` | All three FK sites validated. |
| AC: removeWorkspaceMember rejects self-target; cascades event memberships | Implemented | `remove-workspace-member.ts:30-31,54-56,76` | Self-target checked pre-lock + under lock. |

## Implementation vs spec differences

All differences below are **non-defects**. Per the repo's "code > specs" precedence, these are spec-update items, not bugs.

- **DIFF1 — `createEvent` returns active, not draft.** Spec: `createEvent` defaults `status='draft'`, `activateEvent` is the only draft→active path. Code: `createEvent` builds dates/guestlists/items from the wizard input and immediately sets `status='active'`, recording `event.activated`; the ≥1-date invariant is preserved because `createEventInputSchema` rejects empty dates. **Assessment: spec likely outdated.** Files: `events/mutations/create-event.ts`, `create-event/setup-rows.ts`, `packages/validation/src/events/setup.ts`. Action: update spec §State Transitions/§Validation Rules.
- **DIFF2 — 5 system event roles, not 4.** Adds `item_assigner` (items spec). **Spec outdated.** `roles.constants.ts`. Action: note later-spec roles; seed remains idempotent.
- **DIFF3 — Seed does drift-repair (upsert), not insert-only.** On (scope,key) match it updates name/description/permissions to declared values. **Both acceptable** (self-heals drift). `seed-data/system/roles.ts:16-70`.
- **DIFF4 — Admin excludes more than the 5 role-mutation keys.** Also excludes `workspace.deactivate/restore` + 3 billing keys (0015/0020). **Spec outdated.** `roles.constants.ts:14-31`.
- **DIFF5 — Non-owner workspace roles carry `partner.*` keys.** Per a 2026-05-30 decision (spec 0030). **Spec outdated** (0001 is historical). `roles.constants.ts:104-165`.
- **DIFF6 — Stale schema/repo paths in spec.** Spec audit-notes/Data Model reference `apps/api/src/db/schema` and `apps/api/src/db/repositories`, which **no longer exist** (now `packages/database/src/{schema,repositories}`). **Spec outdated — doc fix.** `docs/specs/0001-core-foundation.md:11-25,125,947`.
- **DIFF7 — Evolved GraphQL signatures.** `events` is now a Relay cursor connection (`events(workspaceSlug, first/after/sort/filter)`); `permissionCatalog(workspaceId)` is gated by `workspace.permissions.view` (stricter than the argless spec signature, and consistent with the spec's own permission table). **Spec outdated.** `events/queries/events.ts`, `workspaces/queries/permission-catalog.ts`.
- **DIFF8 — Event-permission loader keyed (userId, eventId).** Precomputes the full union internally; repo path still uses (membershipId, eventId). **Both acceptable** (identical semantics). `loaders/viewer-permissions.ts:31-46`.

## Code quality findings

### Critical
None.

### High
None.

### Medium
None.

### Low

- **CQ1 — `restoreRole` maps a concurrent name-conflict to an untyped 500.** `assertRoleNameAvailable` runs *outside* the transaction (no lock/recheck), then `clearDeletedAt` runs inside the tx without `mapUniqueViolation`. A concurrent same-name create/restore makes the partial unique index raise a raw Postgres unique violation → `INTERNAL_SERVER_ERROR` instead of `CONFLICT`. `create-role.ts:60-67` handles the same race cleanly. **Evidence:** `restore-role.ts:30,37`; `roles.repo.ts:163-178`. **Impact:** data integrity protected by the index (no corruption); rare race yields a confusing 500. **Recommendation:** move the name check inside the locked tx (matching delete-role) and/or wrap `clearDeletedAt` with `mapUniqueViolation→CONFLICT`. **Scope:** Small change.
- **CQ2 — `restoreRole` has zero automated test coverage.** A live, registered mutation with non-trivial branches (system-role reject, not-deleted reject, name-conflict reject, `role.restored` activity), and the spec Test Plan explicitly requires it. `grep restoreRole --include=*.test.ts` → no matches. **Evidence:** `restore-role.ts`; `workspaces/resolvers.ts:19,61,100`. **Impact:** restore regressions ship undetected — the lone coverage gap in an otherwise well-tested surface. **Recommendation:** add integration tests (happy path WORKSPACE+EVENT clears `deletedAt` + emits `role.restored`; name-conflict → CONFLICT; non-deleted → INVALID_INPUT; system role → FORBIDDEN). **Scope:** Small change.
- **CQ3 — `toGraphQLRole` silently drops permission keys absent from the catalog.** Defensive `.map→.filter(undefined)` hides catalog/seed drift with no signal. `updateRolePermissions` rejects unknown keys on write, so stored unknowns should be rare. **Evidence:** `roles/mapper.ts`. **Recommendation:** acceptable as-is; optionally log a server-side warning on drift. **Scope:** Small change.

## Test coverage findings

- **Existing (strong):** `stacked-roles.integration.test.ts` (role unions, scoping, grant negatives), `seed-data/system/roles.integration.test.ts` (11 roles, idempotency, drift-repair, no-dup), `workspaces/roles/resolvers.integration.test.ts` (includeDeleted, case-insensitive dup, cross-scope reject, system-role FORBIDDEN, deleteRole CONFLICT, permissionCatalog gating + anti-enumeration, no cross-workspace count leak), `packages/validation/src/create-event.test.ts`, `event-dates.repo.test.ts`, plus `owner-target/last-owner/assertions/permissions` unit tests.
- **Missing:** **`restoreRole` — nothing anywhere** (clears-deletedAt, name-conflict CONFLICT, non-deleted INVALID_INPUT, system-role FORBIDDEN, `role.restored` activity); spec Test Plan calls out the EVENT-scope restore + name-conflict case specifically.
- **Edge cases not covered:** `restoreRole` concurrent same-name race (DB-protected, untyped 500 today — CQ1); `restoreRole` on an EVENT-scope custom role.
- **Recommended tests:** the four `restoreRole` integration cases above (both scopes); optional: a dedicated "plain `acceptWorkspaceInvitation` (no grants) creates active membership + zero event memberships" assertion at the 0001 surface.

## Dead code and duplication

None found. Activity writes correctly funnel through `core/activity/record.ts`; repos are factories; no unused helpers identified in the 0001 surface.

## Readability, comments, and JSDoc

- **Readability (Low):** `roles/assignability.ts:24` uses `permission as PermissionKey` purely for a `Set.has` lookup. Type `OWNER_ONLY_ASSIGNMENT_PERMISSIONS` as `ReadonlySet<string>` to drop the cosmetic cast (or leave as-is — benign).

## Security, permissions, and data consistency

All findings are **Low / positive** — the model is implemented per spec and hardened beyond it.

- **SEC1 (authorization) — correct + hardened.** Backend-enforced workspace isolation; workspace∪event union for event-scoped checks; Owner checks resolved by `(key,scope,is_system)` not UUID; **added** privilege-escalation guards (can't assign/grant permissions you don't hold) and self-lockout protection on event-membership revoke. `members/access.ts:36-46,119-136`; `events/helpers/permissions.ts:80-107`; `roles/assignability.ts:17-39`; `memberships/grantability.ts:53-137`. Action: document these additions in their owning later specs so they aren't mistaken for drift.
- **SEC2 (token) — correct.** Invitation token: 18-byte b64url raw (24ch), stored only as HMAC-SHA256 truncated 24, never returned by reads, activity metadata recursively scrubbed. `invitations/token.ts:7-19`; `mapper.ts:10,46`; `core/activity/metadata.ts:4-64`.
- **SEC3 (transaction) — correct.** Contended state serialized via `lockWorkspaceMemberships`/`lockEventSchedule` with re-validation under lock; activity rows written in the same tx. Lone exception: `restoreRole`'s pre-lock name check (CQ1).
- **SEC4 (workspace-isolation) — correct.** Permission joins enforce active membership, non-deleted roles, non-deactivated workspaces; custom roles never leak across workspaces (mapper carries `workspaceContextId` separately).

## Recommended action plan

1. **Must fix before production:** none.
2. **Should fix soon:** CQ2 — add `restoreRole` integration tests (the only material coverage gap).
3. **Nice to have:** CQ1 — make `restoreRole` name-conflict return typed `CONFLICT` (move check under lock / wrap with `mapUniqueViolation`); CQ3 — log catalog drift; drop the `as PermissionKey` cast in `assignability.ts`.
4. **Spec/documentation updates:**
   - DIFF6 — fix stale `apps/api/src/db/{schema,repositories}` paths → `packages/database/...` (spec lines ~11-25, 125, 947).
   - DIFF1 — document that `createEvent` returns an immediately-active event with ≥1 required date.
   - DIFF4 — note Admin also excludes workspace-lifecycle (0015) + billing keys.
   - DIFF2/DIFF5/DIFF7 — add cross-references for `item_assigner`, `partner.*` grants, the events Relay connection, and the gated `permissionCatalog`.

## Open questions for Gijs

> **All open questions resolved 2026-06-17.** Decisions are recorded in [the overall summary](0000-overall-validation-summary.md#resolved-decisions-2026-06-17-owner) (§Resolved decisions); the questions below are retained as the record of what was decided.


None blocking. 0001 is a clean, shipped baseline; all differences are spec-maintenance items.
