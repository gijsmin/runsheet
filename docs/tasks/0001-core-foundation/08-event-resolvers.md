# 08. Event, event-date, and event-membership resolvers

## Goal

Implement the events module: event CRUD with the `draft → active → archived` status lifecycle and final-delete semantics; event-date time-window mutations with overlap detection; event-membership grant / revoke for one event at a time; and the corresponding queries (`events`, `event`, `eventDates`, `eventMemberships`). Wire the events slice into `apps/api/src/modules/resolvers.ts`. Every event-scoped action authorizes by union of workspace-role and event-membership permissions.

## Context

Events are the operational context inside a workspace. Spec §State Transitions defines the status lifecycle and the delete-as-final rule; spec §Permission Rules defines the union check for event-scoped actions. Event dates are time windows (`starts_at`/`ends_at`) with strict overlap rules.

Sources of truth, cited by section name:

- [docs/specs/0001-core-foundation.md](../../specs/0001-core-foundation.md) §API / Handler Changes (Event queries / mutations, event-date / event-membership operations), §Validation Rules (event + event dates + event memberships), §State Transitions (event status, event membership), §Permission Rules (action → permission key map; event-scoped union), §Bootstrap (no auto-event-membership for the creator), §Activity Log.
- [AGENTS.md](../../../AGENTS.md) §4 (module structure), §5 (resolver workflow, scalars, loaders), §11 (logger rules).
- [docs/ai/CONVENTIONS.md](../../ai/CONVENTIONS.md) §Event Lifecycle Conventions, §Workspace_id Denormalization, §Soft-Delete Conventions.
- [docs/ai/AGENTS.md](../../ai/AGENTS.md) §MVP Limits (status uses stored `draft`/`active`/`archived`; schedule display states derived from `event_dates`).

Domain context: [docs/domains/events.md](../../domains/events.md), [docs/domains/users-roles-and-permissions.md](../../domains/users-roles-and-permissions.md).

`docs/specs/0001-core-foundation.md` is the source of truth. If this task file and the spec diverge, follow the spec and update this task file in a separate documentation correction.

## Files likely touched

Likely paths, to be adapted to existing repo conventions:

- `apps/api/src/modules/events/module.ts` — exports the slice + (empty in MVP) routes plugin.
- `apps/api/src/modules/events/resolvers.ts` — slice composer using `satisfies Pick<...>`.
- `apps/api/src/modules/events/event.mapper.ts` — DB row → `Event` shape (status enum casing DB lowercase → GraphQL `UPPER_SNAKE_CASE`).
- `apps/api/src/modules/events/event-date.mapper.ts`.
- `apps/api/src/modules/events/event-membership.mapper.ts`.
- `apps/api/src/modules/events/queries/{events,event,event-dates,event-memberships}.ts`.
- `apps/api/src/modules/events/mutations/{create-event,update-event,activate-event,archive-event,restore-event,soft-delete-event,create-event-date,update-event-date,remove-event-date,grant-event-membership,revoke-event-membership}.ts`.
- `apps/api/src/modules/events/helpers/schedule-state.ts` — derives `UPCOMING` / `CURRENT` / `PAST` from `event_dates` when `status = 'active'` and ≥1 date exists.
- `packages/validation/src/index.ts` — add zod schemas for every mutation input. Schemas remain portable for 0004's `zodResolver`: no DB / fetch / request-context / Node-only / environment-specific imports.
- `apps/api/src/modules/resolvers.ts` — register the events slice.

**Module-file naming.** All modules use the folder-scoped convention (`module.ts`, `resolvers.ts`, `mapper.ts`, etc.).

If the repo has an existing module/repository/config/test naming convention, follow the existing convention over the suggested path.

## Required behavior

- **Authorization (every event-scoped action):**
  - Uses the event-permission union helper from task 04: combines `resolveMembershipAccess(userId, workspaceId).permissionKeys` with `loadEventMembershipPermissions(membershipId, eventId)` for the target event, checks the required key against the union (spec §Permission Rules). Workspace-wide event permissions held on the workspace role grant the action on every event in the workspace.
  - `event.create` is workspace-scoped (no target event exists yet).

- **Event mutations:**
  - `createEvent(workspaceId, input)`: requires workspace permission `event.create`. `name` 1–120; `timezone` required and validated via the existing project / runtime-approved approach. Spec §Validation Rules names `Intl.supportedValuesOf("timeZone")`; the project's Node runtime is `>=24` per AGENTS.md §3, so `Intl.supportedValuesOf("timeZone")` is acceptable. If the test environment ever lacks support, fall back to a stable shared timezone list or the existing project convention rather than failing tests. Defaults `status = 'draft'`, `created_by = caller`. **Does not auto-create an event membership for the creator** (spec §Bootstrap). Writes `event.created` activity.
  - `updateEvent(eventId, input)`: requires `event.update` (event-scoped). Rejected if target event has `status = 'archived'` or `deleted_at IS NOT NULL`. Updatable: `name`, `description`, `location`, `timezone`. Writes `event.updated` with changed-fields metadata in `{ field: { from, to } }` shape.
  - `activateEvent(eventId)`: requires `event.update`. Target must have `status = 'draft'` and `deleted_at IS NULL` and ≥1 event date. Sets `status = 'active'`. No spec-named activity row (the spec lists `event.archived`/`event.restored`/`event.deleted` but no `event.activated`; if no canonical activity type exists, leave a `TODO(0001-09)` marker noting the gap — task 09 confirms and either adds the type to `docs/domains/activity.md` or accepts the omission).
  - `archiveEvent(eventId)`: requires `event.archive`. Target must be `active` and not deleted. Sets `status = 'archived'`, `archived_at = now()`. Writes `event.archived`.
  - `restoreEvent(eventId)`: requires `event.restore`. Target must be `archived` and not deleted. Sets `status = 'active'`, clears `archived_at`. Writes `event.restored`.
  - `softDeleteEvent(eventId)`: requires `event.delete`. Target must have `deleted_at IS NULL`; any status allowed. Sets `deleted_at = now()`. Writes `event.deleted` with `{ prior_status }` metadata. Final from product perspective in MVP — there is no `restoreSoftDeletedEvent` mutation.

- **Event-date mutations** (all reject when parent event is `archived` or deleted):
  - `createEventDate(eventId, input)`: requires `event.update`. `starts_at` required; `ends_at` required and strictly greater than `starts_at`; `name` optional ≤80; `is_show_day` defaults false. Reject overlap with any existing event date in the same event (half-open `[starts_at, ends_at)` intervals; touching boundaries don't overlap). Writes `event.date_created` with `{ starts_at, ends_at, name, is_show_day }`.
  - `updateEventDate(eventDateId, input)`: requires `event.update`. After update, `ends_at > starts_at` must hold; overlap check excludes the current row. Writes `event.date_updated` with changed fields.
  - `removeEventDate(eventDateId)`: requires `event.update`. Reject if the parent event is `active` and the removal would leave zero dates. Draft events may end with zero dates. Writes `event.date_removed`.

- **Event-membership mutations:**
  - `grantEventMembership(input)`: requires `event.members.manage` on the target event. `input.eventId` required (no all-events memberships). Target `workspaceMembershipId` must be `active` and in the same workspace as the event. `roleId` must reference a role with `scope = 'event'` and `deleted_at IS NULL`; if `is_system = false`, `workspace_id` must match the event's workspace. The event must belong to the same workspace and not be deleted. Reject duplicates per the unique constraint `(workspace_membership_id, event_id, role_id)`. Writes `event.membership_granted` with `{ workspace_membership_id, role_id, event_id }`.
  - `revokeEventMembership(eventMembershipId)`: requires `event.members.manage` on the target event. Removes the row. Writes `event.membership_revoked`.

- **Queries:**
  - `events(workspaceId, filter?)`: requires an active workspace membership; returns events the caller has `event.view` on (workspace-role permission applies to every event; otherwise filter by event memberships). Default excludes deleted; archive filtering follows the spec's "Archived events are excluded from default operational lists" rule (likely a default `excludeArchived` field on `EventListFilter`).
  - `event(id)`: requires `event.view`.
  - `eventDates(eventId)`: requires `event.view`; sorted by `(starts_at, name)`.
  - `eventMemberships(workspaceId, filter)`: requires `event.members.manage` (or equivalent per spec) on the event when `eventId` is in the filter; for `memberId`-only queries, requires the workspace membership-view permission. The resolver enforces that at least one of `eventId` or `memberId` is supplied (spec note: "the application may enforce this").

- **Schedule-state helper:**
  - Derives `EventScheduleState` only when `Event.status === 'ACTIVE'` and the event has ≥1 date. Otherwise null.
  - `UPCOMING` when `min(starts_at) > now()`; `CURRENT` when `min(starts_at) <= now() <= max(ends_at)`; `PAST` when `max(ends_at) < now()`. Boundary cases at `starts_at == now()` and `ends_at == now()` follow the spec's inclusive bounds.

- **General constraints:**
  - Per-resolver files own input parsing (`@runsheet/validation`), DB calls (via repos from task 03), helpers, errors, and response mapping (AGENTS.md §5). No service / use-case / facade layer.
  - **Validation requiring DB state** (event-date overlap, "is this the last date when status is active", cross-workspace event check) lives in resolver / helper logic, **not** in the shared zod schema. The zod schema verifies only declarative shape: `endsAt > startsAt`, `name` length, `isShowDay` is boolean, timezone is a non-empty string.
  - **Transactional invariants:** event mutations that touch event_dates or event_memberships in one operation run in a single transaction; delete + activity row in one transaction; grant + activity row in one transaction; revoke + activity row in one transaction.
  - Each mutation either writes the canonical activity row inline (via `activityLogRepo.insert`) **or** leaves a `TODO(0001-09)` marker citing the exact activity type.
  - Typed GraphQL errors use stable `extensions.code` values.
  - Mappers convert DB rows to GraphQL shapes including enum casing (`draft`/`active`/`archived` → `DRAFT`/`ACTIVE`/`ARCHIVED`). Mappers do not perform authorization decisions.
  - Logger calls use the `{ msg: "..." }` form per AGENTS.md §11.
  - Validation schemas in `@runsheet/validation` remain portable for 0004's `zodResolver`.

## Out of scope

- Image / file fields on events (deferred to 0002).
- Updating the role of an existing event membership in place — MVP requires revoke-and-grant (spec §State Transitions, §API / Handler Changes).
- Workspace-level CRUD and member management (task 06).
- Invitation flow (task 07).
- Cross-cutting activity audit and shared writer helper (task 09).
- 0002 files/media and 0004 dashboard implementation (`react-hook-form` + `zodResolver` wiring, `@runsheet/ui` primitive usage including `EmptyState`, `Field`, `Spinner`).

## Acceptance criteria

- [ ] All operations listed in "Required behavior" exist as one-file-per-handler in `mutations/` or `queries/` and are composed in `apps/api/src/modules/events/resolvers.ts` with `satisfies Pick<...>`.
- [ ] `apps/api/src/modules/events/module.ts` exports the slice (and the empty routes plugin) per AGENTS.md §4.
- [ ] `createEvent` does NOT auto-create an event membership for the creator.
- [ ] `activateEvent` requires ≥1 event date and `deleted_at IS NULL`.
- [ ] Archived events are read-only except for `restoreEvent` and `softDeleteEvent`. Deleted events reject every status and event-date mutation.
- [ ] `removeEventDate` rejects when removing would leave an active event with zero dates; drafts may end with zero dates.
- [ ] `grantEventMembership` rejects: missing `eventId`, `scope = 'workspace'` role, inactive workspace membership, cross-workspace event, deleted event. Duplicates rejected per the unique `(workspace_membership_id, event_id, role_id)` constraint.
- [ ] `eventMemberships` query requires at least one of `eventId` or `memberId`.
- [ ] Every event-scoped authorization uses the union helper from task 04 (workspace-role permissions ∪ event-membership permissions).
- [ ] Schedule-state derivation matches spec's boundary semantics; null for drafts and for active events without dates (which cannot exist).
- [ ] Each mutation writes the canonical activity row inline OR leaves a `TODO(0001-09)` marker citing the exact activity type. `event.deleted` metadata records the prior status. `event.membership_granted` metadata records `workspace_membership_id`, `role_id`, `event_id`.
- [ ] Validation requiring DB state lives in resolver / helper logic, not in shared zod schemas. Shared zod schemas remain portable (no DB / fetch / request-context / Node-only imports).
- [ ] Typed GraphQL errors use stable `extensions.code` values; no raw DB or implementation messages leak.
- [ ] **Concurrency-sensitive paths verified:** duplicate `grantEventMembership` attempts are rejected by the unique constraint under concurrent requests; `removeEventDate` "last-date-when-active" check is safe under concurrent date removals.
- [ ] No service / use-case / facade layer added.
- [ ] Implementation remains within this task's scope and does not implement later tasks.
- [ ] Existing project conventions are followed over suggested paths when they differ.
- [ ] Targeted tests for this task are added or explicitly deferred with a reason.

## Test expectations

Mapped to spec §Test Plan bullets:

- **Unit (no DB):**
  - Schedule-state derivation: upcoming / current / past for single-window and multi-window events; null for drafts; boundary cases at `starts_at == now()` and `ends_at == now()`.
  - Event-date validation: `ends_at` must be strictly greater than `starts_at`.
  - Event permission union helper end-to-end (per task 04's tests, reused here in event-resolver wiring tests).

- **Integration (`*.integration.test.ts`, using the shared app/DB helpers with `TEST_DATABASE_URL`):**
  - `createEvent` requires `timezone`; defaults `status = 'draft'`; no event membership is created.
  - `activateEvent` requires ≥1 event date.
  - Event `status` column stores `draft|active|archived`. GraphQL exposes `Event.status: EventStatus!`.
  - Archive ↔ restore round-trips; delete hides from default list; no delete-restore mutation exists.
  - `restoreEvent` only acts on archived non-deleted events.
  - `softDeleteEvent` allowed from any non-deleted status; activity metadata records prior `status`.
  - `updateEvent`, status mutations, and event-date mutations reject archived / deleted targets per the rules.
  - Event date with `starts_at = 2026-05-04T11:00:00+02:00` and `ends_at = 2026-05-04T23:00:00+02:00` is created and persisted.
  - Event date with `ends_at <= starts_at` is rejected on create and update.
  - `removeEventDate` allows zero-date end state for draft events; rejects zero-date end state for active events.
  - Sort order is `(starts_at, name)`.
  - Overlap detection: two event dates for the same event must not overlap per the half-open `[starts_at, ends_at)` rule; touching boundaries (one's `ends_at == another's starts_at`) do not overlap.

- **Stacked-roles authorization** (covered cross-cutting in task 10; this ticket exercises minimal happy + denial paths via `grantEventMembership` and event-scoped mutations):
  - A workspace member with the `event_creator` workspace role can create events but cannot view existing events without an event membership.
  - A member with the Viewer workspace role + `event_manager` event membership for event X can manage event X but cannot see event Y.
  - `grantEventMembership` rejects when `eventId` is missing or null; when `role_id` has `scope = 'workspace'`; when target workspace membership is not active; when `event_id` points to a different workspace; when the event is deleted.
  - Duplicate grants rejected per the unique `(workspace_membership_id, event_id, role_id)` constraint.
  - `revokeEventMembership` removes the row and records `event.membership_revoked`.

Product tests are co-located under `apps/api/src/modules/events/` per AGENTS.md §13; DB-dependent tests use `*.integration.test.ts` and the shared helpers for setup/skips.

## Dependencies on earlier tasks

- 03. Repository layer — `events`, `event-dates`, `event-memberships`, `roles`, `workspace-memberships`, `activity-log` repos.
- 04. Permission helpers, guards, and loaders — workspace permission guard, event-permission union helper, DataLoaders (`eventById`, `eventDatesByEventId`, `eventMembershipsByMembership`, `eventMembershipPermissions`).
- 05. GraphQL SDL — generated types and `Query` / `Mutation` extensions for events.
- 06. Workspace, role, and member-management resolvers — workspaces module skeleton, `role.mapper.ts`, and `member.mapper.ts` are reused inside event-membership mapping.
