# 09. Activity log integration

## Goal

Introduce the canonical activity-writer helper, audit every mutation from tasks 06–08, and replace every `TODO(0001-09)` marker with the corresponding canonical activity write. Activity rows go in the same transaction as the state change wherever possible, and metadata follows the spec / domain rules (no raw tokens, hashes, password fields, raw file URLs, or storage keys). Append redaction entries to `packages/observability/src/redaction.ts` for any new sensitive field names introduced by this task's metadata. **No mutation from spec 0001 is considered complete until this task passes its audit.**

## Context

Spec §Activity Log enumerates every canonical activity type for spec 0001, and `docs/domains/activity.md` is canonical for activity type strings (AGENTS §Canonical Authorities). Tasks 06–08 write activity rows inline via `activityLogRepo.insert` (shipped in task 03) or leave clearly marked `TODO(0001-09)` placeholders. This task standardizes the call sites through a shared helper, clears every TODO, and verifies metadata redaction across the surface.

Sources of truth, cited by section name:

- [docs/specs/0001-core-foundation.md](../../specs/0001-core-foundation.md) §Activity Log (canonical types and metadata shapes), §`activity_log` Rules (append-only; metadata never contains raw tokens, hashes, password fields, raw file URLs, storage keys; activity creation runs in the same transaction as the state change where reasonable).
- [docs/ai/CONVENTIONS.md](../../ai/CONVENTIONS.md) §Activity Conventions (structured JSON metadata; never raw secrets / tokens / codes / hashes / password fields / storage keys; current state on the domain record, not on activity).
- [docs/ai/AGENTS.md](../../ai/AGENTS.md) §Security Rules (raw tokens never logged / exported / in activity metadata / returned to clients beyond a single one-time render), §Canonical Authorities (`docs/domains/activity.md` is canonical for activity type strings).
- [AGENTS.md](../../../AGENTS.md) §11 (logging redaction; never log GraphQL variables, tokens, cookies, password hashes, refresh-token hashes, raw passwords), §12 (local-before-shared: helper starts inside the workspaces module unless a second consumer materializes).

Domain context: [docs/domains/activity.md](../../domains/activity.md) — canonical for activity type strings.

`docs/specs/0001-core-foundation.md` is the source of truth. If this task file and the spec diverge, follow the spec and update this task file in a separate documentation correction.

## Files likely touched

Likely paths, to be adapted to existing repo conventions:

- `apps/api/src/modules/workspaces/helpers/record-activity.ts` — thin wrapper around `activityLogRepo.insert` that enforces metadata redaction. Start inside the workspaces module per AGENTS.md §12 "local before shared"; relocate to `apps/api/src/core/activity/record.ts` only if a second non-foundation consumer materializes outside this spec.
- Per-mutation files under `apps/api/src/modules/workspaces/mutations/` and `apps/api/src/modules/events/mutations/` (from tasks 06–08) — replace `TODO(0001-09)` markers with helper calls; normalize already-inline `activityLogRepo.insert` calls to use the helper.
- `packages/observability/src/redaction.ts` — append any new sensitive field names that show up in activity metadata structures (rare; most activity fields are non-sensitive identifiers).

If the repo has an existing module/repository/config/test naming convention, follow the existing convention over the suggested path.

## Required behavior

- **Activity-writer helper signature** (suggested; adapt to repo style):
  ```ts
  recordActivity(db: DbOrTx, input: RecordActivityInput): Promise<void>
  ```
  where `RecordActivityInput` mirrors the `activity_log` columns from spec §Data Model Changes: `workspaceId`, optional `eventId`, `actorType` (`user` | `system`), optional `actorUserId`, optional `actorLabel`, `type` (the canonical string), `summary`, `targetType`, `targetId`, `metadata` (structured JSON).
- **Redaction enforcement:** the helper validates / strips disallowed keys from `metadata` before insertion. Disallowed fields include any key matching a denylist of sensitive substrings (e.g. `token`, `hash`, `password`, `secret`, `storage_key`, raw URL fields). The denylist is centralized so future activity types inherit it; sources are `packages/observability/src/redaction.ts` and AGENTS §Security Rules / CONVENTIONS §Activity Conventions.
- **Transaction propagation:** the helper accepts `DbOrTx` so resolvers can pass their transaction handle; activity insert runs inside the same transaction as the state change wherever possible (spec §`activity_log` Rules).
- **Metadata shape conventions enforced by the helper or per-call site:**
  - Field-change deltas use `{ field: { from, to } }` shape (spec §Activity Log "Metadata rules").
  - Permission-set changes use `{ added, removed, final_count }` (spec §Activity Log "Metadata rules").
  - `event.deleted` metadata records the prior `status`.
  - `event.membership_granted` metadata records `workspace_membership_id`, `role_id`, `event_id`.
  - `role.created` metadata records `{ role_id, scope, is_system, workspace_id, name, initial_permission_count }`.
  - `role.updated` metadata records `{ role_id, scope, is_system, workspace_id }` plus changed fields.
  - `role.permissions_changed` metadata records `{ role_id, scope, is_system, workspace_id, added, removed, final_count }`.
  - `role.deleted` and `role.restored` metadata record `{ role_id, scope, workspace_id }`.
  - `workspace.invitation_revoked` metadata records `{ reason }` (`'manual'` or `'superseded_by_resend'`).
  - `workspace.member_invited` metadata records `{ invited_email, role_id, expires_at }` — never the raw token or hash.
  - `workspace.member_joined` metadata records `{ invitation_id, role_id }`.
- **Audit / normalization pass:**
  - Every mutation in spec 0001 writes exactly one activity row of the correct canonical type. The audit confirms:
    - Workspace + membership types: `workspace.created`, `workspace.updated`, `workspace.member_invited`, `workspace.invitation_revoked`, `workspace.member_joined`, `workspace.member_role_changed`, `workspace.member_removed`.
    - Role types: `role.created`, `role.updated`, `role.permissions_changed`, `role.deleted`, `role.restored`.
    - Event types: `event.created`, `event.updated`, `event.date_created`, `event.date_updated`, `event.date_removed`, `event.archived`, `event.restored`, `event.deleted`, `event.membership_granted`, `event.membership_revoked`.
  - **`activateEvent` gap from task 08:** the spec lists no canonical `event.activated` type. Confirm with `docs/domains/activity.md` during the audit. If no canonical type exists, leave the call site without an activity row and document the omission in this ticket's PR (do not invent a type). If a type is added to `docs/domains/activity.md` in a separate change, this task records it.
  - Every `TODO(0001-09)` marker introduced by tasks 06–08 is replaced with the canonical helper call. No such marker remains anywhere in the codebase after this task lands.
- **No read-side resolvers in this ticket.** Spec 0001 does not list GraphQL operations for `viewWorkspaceActivity` / `viewEventActivity`; the permission keys exist in the catalog but the read side is deferred to a later spec.
- **Logger discipline:** never log activity metadata that contains user-supplied free-text (e.g. workspace `name`, event `name`) at info level if it could include sensitive content. Stay aligned with AGENTS.md §11. Activity row inserts themselves are not logged.

## Out of scope

- The `viewWorkspaceActivity` / `viewEventActivity` GraphQL query operations — permission keys exist in the catalog but spec 0001 does not list these operations under §GraphQL operations. Activity read-side is deferred.
- Modifying the activity_log schema or repo (those landed in tasks 01 and 03).
- Authorship of new activity type strings — `docs/domains/activity.md` is canonical (AGENTS §Canonical Authorities). If the audit reveals a missing canonical type (e.g. `event.activated`), document the gap rather than invent the type.
- 0002 files/media and 0004 dashboard implementation (`react-hook-form` + `zodResolver` wiring, `@runsheet/ui` primitive usage including `EmptyState`, `Field`, `Spinner`).

## Acceptance criteria

- [ ] The `recordActivity` helper exists and wraps `activityLogRepo.insert`, accepting `DbOrTx` so callers can pass an active transaction.
- [ ] The helper enforces metadata redaction (no raw tokens, hashes, password fields, raw file URLs, storage keys) using a shared denylist.
- [ ] Activity writes from tasks 06–08 run in the same transaction as their state change wherever possible.
- [ ] No `TODO(0001-09)` activity placeholders remain anywhere in the codebase.
- [ ] Every mutation in spec 0001 writes exactly one activity row of the correct canonical type with metadata of the spec-defined shape.
- [ ] Metadata shape conventions match the spec exactly:
  - Field deltas as `{ field: { from, to } }`.
  - Permission-set changes as `{ added, removed, final_count }`.
  - `event.deleted` records prior status.
  - `event.membership_granted` records `workspace_membership_id`, `role_id`, `event_id`.
  - Role CRUD rows include `scope` in metadata.
  - `workspace.invitation_revoked` records `reason` (`'manual'` or `'superseded_by_resend'`).
- [ ] `packages/observability/src/redaction.ts` is updated for any new sensitive field names introduced by activity metadata structures (likely none beyond the existing denylist).
- [ ] No `viewWorkspaceActivity` / `viewEventActivity` GraphQL operations are added.
- [ ] Implementation remains within this task's scope and does not implement later tasks.
- [ ] Existing project conventions are followed over suggested paths when they differ.
- [ ] Targeted tests for this task are added or explicitly deferred with a reason.

## Test expectations

Mapped to spec §Test Plan bullets (Activity section):

- **Integration (`*.integration.test.ts`, using the shared app/DB helpers with `TEST_DATABASE_URL`):**
  - Each mutation writes an activity row with the canonical type, correct target, and metadata that contains no tokens, hashes, file URLs, password fields, or storage keys.
  - `event.deleted` metadata records the prior `status`.
  - `event.date_created` metadata includes `starts_at`, `ends_at`, `name`, `is_show_day`.
  - `event.membership_granted` metadata includes `workspace_membership_id`, `role_id`, `event_id`.
  - Role CRUD writes `role.created`, `role.updated`, `role.permissions_changed`, `role.deleted`, `role.restored` with `scope` in metadata.
  - `workspace.invitation_revoked` includes `reason`.
- **Unit:**
  - Helper rejects (or strips) disallowed keys in `metadata` (e.g. raw tokens, hashes, password fields, storage keys, raw file URLs).
  - Helper preserves allowed fields verbatim.

Product tests are co-located under `apps/api/src/**` per AGENTS.md §13; DB-dependent tests use `*.integration.test.ts` and the shared helpers for setup/skips.

## Dependencies on earlier tasks

- 03. Repository layer — `activityLogRepo.insert` (the underlying append-only insert exported from `apps/api/src/db/repositories/activity-log.repo.ts`).
- 06. Workspace, role, and member-management resolvers — call sites being normalized.
- 07. Invitation resolvers — call sites being normalized.
- 08. Event, event-date, and event-membership resolvers — call sites being normalized.
