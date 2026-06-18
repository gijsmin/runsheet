# 0035 — Attendee Check-in and Item Issuing

## Status

shipped

The canonical status vocabulary is `draft`, `in review`, `approved`, `in progress`,
`shipped`, `deferred`, `archived` (per `docs/ai/SPEC_TEMPLATE.md`). This spec is
`shipped`: the backend landed in WP-19 and the frontend (item-issuing UI + read-only
lifecycle/check-in display) in WP-28, both Verified 2026-06-18. The four intake Open
Questions were resolved inline. Implementation tracking:
`docs/specs/validation/0000-implementation-progress.md` (WP-19, WP-28).

## Context

Check-in is the live operational flow for verifying attendees, marking attendance,
and issuing assigned items during an event (`docs/domains/check-in.md` §"Purpose").
The attendee record and its directly-owned sub-records — including the `assigned_items`
**foundation table** (assign/remove only, status `approved`, no issuing columns) —
shipped in `0029`. `0029` explicitly deferred check-in records, undo, attendee-present
state, and the assigned-item issuing columns (`issued_at`, `issued_by_*`, `issue_source`)
to "future Check-in / Briefing specs"
(`docs/specs/0029-attendees-custom-field-values-and-basic-item-assignment.md`
§"Non-Goals / Out of Scope"). This spec completed that work: WP-19 shipped the
`check_ins` table, the `assigned_items` issuing columns, the six mutations, the read
surface, permissions, and activity; WP-28 shipped the frontend item-issuing UI and the
read-only lifecycle/check-in display (both Verified 2026-06-18).

This spec ships the **backend** for both check-in and item issuing in full — the
`check_ins` record, the additive issuing columns on `assigned_items`, the mutations,
the read surface, the permissions, and the activity — so a future dedicated check-in
page (a separate spec) has a complete backend to consume. On the **frontend**, this
spec ships **item-issuing UI only**, on the existing attendee-detail Items tab
(`0029`'s attendee surface), plus a **read-only display** of the derived
Issued / Checked-in lifecycle stage.

### Scope split (read carefully — the slug is not "check-in page included")

- **Backend (full):** check-in (perform/undo) **and** item issuing both ship.
- **Frontend (this spec):** **item-issuing UI only**, on the attendee-detail Items
  tab, with `issue_source = internal`; plus a **read-only lifecycle display** of the
  derived Issued / Checked-in stage in the attendee-detail header.
- **No check-in action UI** on the attendee page. Performing a check-in (the check-in
  action, search, station context, recent check-ins) lives on a **future dedicated
  check-in page** — a separate spec that consumes this spec's backend. The check-in
  mutations exist and are tested here; they are simply not wired to an attendee-page
  affordance.

Attendee `status` remains `pending`/`approved`/`declined` (`docs/domains/attendees.md`
§"Attendee Status"). **Issued** (per-row `issued_at`) and **Checked-in** (an active
`check_ins` record) are **derived**, never statuses (`docs/domains/check-in.md`
§"Active Check-in", §"Current Check-in State"; `docs/domains/items.md`
§"Assigned Item Status Field": "Issued should not be a status").

## Goals

- New `check_ins` table scoped to event/attendee, with undo via `undone_at` (history
  preserved, never deleted) and exactly **one active check-in per attendee** enforced
  by a partial unique index plus a row lock.
- Additive issuing columns on `assigned_items` (`issued_at`,
  `issued_by_actor_type`, `issued_by_actor_id`, `issue_source`) — no backfill.
- Check-in mutations (`checkInAttendee`, `undoAttendeeCheckIn`) — backend + tests only.
- Item-issuing mutations (`issueAssignedItem(s)`, `undoIssueAssignedItem(s)`) — backend
  + the attendee-detail Items-tab UI.
- A derived read surface: per-row issuing fields, `CheckIn` type, `Attendee.activeCheckIn`,
  and a derived `Attendee.lifecycleStage` computed server-side so the client never
  re-implements precedence.
- New `checkin` permission category (`checkin.view/perform/undo`) and an `item.issue`
  key, assigned to seeded roles.
- New check-in and assigned-item-issuing activity types.
- Attendee-detail item-issuing affordances (issue one / issue remaining in group /
  undo-issue one) and a read-only derived lifecycle badge in the attendee-detail header.

## Non-Goals / Out of Scope

- **Check-in action UI** (the check-in/undo button, attendee search, event-date selector
  context, recent check-ins, stations, counts dashboard). Owned by a **future dedicated
  check-in-page spec** that consumes this backend. The check-in mutations and reads ship
  here; no attendee-page affordance invokes them.
- **`issue_source = check_in` writes from the dashboard.** The attendee-detail issuing
  path always writes `issue_source = internal`. The `check_in` value is stored in the
  enum (forward-compat, mirroring `0029`) and is written only by the future check-in page;
  no issuing-during-check-in UI ships here (resolved, Open Questions Q1).
- **Downloadable item files / downloads-as-issuing** (`download_file_id`,
  `issue_source = portal_download` / `briefing_page_download`, `assigned_item.downloaded`).
  `download_file_id` is **not** added in this spec (deferred to the Briefing/downloads
  spec). `portal_download` / `briefing_page_download` exist in the enum but are written
  by neither path here (`docs/domains/items.md` §"Assigned Item Record",
  §"Download File Fields").
- **`assigned_items.order_id`** and the `pending`/`declined`/`revoked` request lifecycle
  + `assigned_item.approved`/`declined`/`revoked` activity — owned by `0032`. This spec
  touches none of them.
- **Issue quantity** (issue a specific N from a group) as a distinct UI control. This
  spec ships issue-one and issue-remaining-in-group; arbitrary-quantity entry is a future
  refinement (`docs/domains/check-in.md` §"Issue Quantity").
- **Multiple active check-ins per attendee**, QR/barcode scanning, offline mode,
  stations, quick-undo expiry — all future (`docs/domains/check-in.md` §"Open Questions").
- **Reports / counts surfaces** — future Reports spec.
- **Doc-suggested check-in activity** `checkin.opened` / `checkin.access_denied` /
  `checkin.search_performed` — deferred to the future check-in-page spec (those are
  page-lifecycle events with no surface here).

## Product Docs Consulted

- `docs/product/mvp.md` (§"Check-in", §"Item Issuing")
- `docs/product/core-flows.md` (live check-in / issuing flow)
- `docs/product/vision.md` (§"Attendee", §"Check-in")

## Domain Docs Consulted

- `docs/domains/check-in.md` (check-in record, active/undo check-in, item issuing,
  issue-remaining/all-remaining, revoke-issued, invariants, permissions, access rules,
  data-model notes, activity)
- `docs/domains/items.md` (assigned-item record, issuing fields, `issue_source` values,
  issuing access rules, "Issued should not be a status")
- `docs/domains/attendees.md` (attendee status vs. check-in state vs. issuing; "Editing
  After Check-in"; check-in record kept off the attendee row)
- `docs/domains/activity.md` (canonical `checkin.*` and `assigned_item.issued` /
  `assigned_item.issue_undone` strings, metadata denylist)
- `docs/domains/users-roles-and-permissions.md` (permission catalog + seeded role
  assignment)
- `docs/ai/CONVENTIONS.md` (§"Source-of-Truth Precedence", soft-delete vs. undo markers,
  `workspace_id` denormalization, permission naming, MVP-vs-future rule)

## Decisions Applied

- **Backend-full / frontend-issuing-only slice (implemented).** Both backend flows
  shipped (WP-19); the frontend ships issuing affordances plus a read-only derived
  lifecycle display on the existing `0029` attendee-detail surface (WP-28). The check-in
  action UI is a future dedicated page (see Context, Non-Goals).
- **Check-in is a record, not an attendee field, and is derived.** A new `check_ins`
  table holds check-in state; the attendee row is unchanged. Current check-in state is
  derived from the active (`undone_at IS NULL`) record (`docs/domains/check-in.md`
  §"Active Check-in", §"Current Check-in State"; `docs/domains/attendees.md`
  §"Check-in State": "check-in can be stored as a related check-in record").
- **Undo preserves history.** Undo sets `undone_at`/`undone_by_user_id`; the row is never
  deleted. There is **no `deleted_at`** on `check_ins` — undo is the only reversal, and it
  preserves the row (`docs/domains/check-in.md` §"Undo Check-in", §"Invariants":
  "Undoing check-in preserves history"). Re-check-in after undo is allowed and creates a
  new active record.
- **One active check-in per attendee, race-proof.** Enforced two ways
  (`docs/domains/check-in.md` §"Active Check-in": "only one active check-in record
  should exist per attendee"): a partial unique index
  `uniqueIndex(...).on(attendeeId).where(sql\`undone_at IS NULL\`)` **and** a row lock on
  the attendee inside the check-in transaction, so a concurrency race resolves to exactly
  one active record with a named conflict error (never a 500).
- **Issuing state is additive and derived, never a status.** Add nullable `issued_at`,
  `issued_by_actor_type`, `issued_by_actor_id`, `issue_source` to `assigned_items`
  (`docs/domains/items.md` §"Issued Item", §"Assigned Item Record"). `issued_at IS NULL`
  means not issued; no migration backfill. The `0029` "reserved" comment on the table is
  updated to reflect that these columns are now live (and that `order_id` /
  `download_file_id` remain reserved). **`order_id` is not added here** (owned by `0032`);
  **`download_file_id` is not added here** (deferred to downloads/Briefing).
- **Polymorphic issuing actor, no FK.** `issued_by_actor_id` is a plain `uuid` with **no
  foreign key** because the actor is polymorphic (`user` / `system` / `partner_contact`),
  matching the `issued_by_actor_type` enum. This spec writes only `user` and `system`
  (`docs/domains/items.md` §"Assigned Item Record"). A `user`-typed actor is resolved to a
  user at read time; other types resolve to null.
- **Check-in and issuing are independent.** Issuing does not require an active check-in,
  and undo-check-in never clears `issued_at` (`docs/domains/check-in.md` §"Item Issuing":
  "the two flows are independent"; §"Undo Check-in": "Undoing check-in should not
  automatically reverse issued items unless a separate explicit item action is
  performed"). Both checked-in-with-nothing-issued and issued-but-not-checked-in are valid.
- **`item.issue` gates BOTH issue AND undo-issue — DELIBERATE DEVIATION (recorded).**
  The domain doc suggests a separate `checkin.items.revoke_issued` key for marking issued
  items as not issued (`docs/domains/check-in.md` §"Suggested Check-in Permissions",
  §"Access Rules"). This spec narrows that to a single `item.issue` key that gates both
  directions. Per `docs/ai/CONVENTIONS.md` §"Source-of-Truth Precedence" the domain doc
  outranks the spec, so this narrowing is recorded explicitly (here and in Open Questions),
  not applied silently. This spec also consolidates away the doc-suggested
  `checkin.items.view` / `checkin.items.issue` (folded into `item.issue` +
  existing `item.view`), `checkin.related.view`, and `checkin.activity.view`: related- and
  activity-visibility in check-in ride the existing `0029` `attendee.related.view` /
  `attendee.activity.view` keys. The flat `attendee.checkin` form (which exists in no doc)
  is rejected.
- **Derived lifecycle is computed server-side.** A `lifecycleStage` field on `Attendee`
  (`PENDING|APPROVED|DECLINED|ISSUED|CHECKED_IN`) is computed in a field resolver from
  `status` + `activeCheckIn` + the per-item issued tally, so the client never re-implements
  precedence. Raw signals (`activeCheckIn`, per-row `issuedAt`) are also exposed. This is a
  read convenience, **not** a stored status (`docs/domains/items.md`: "Issued should not be
  a status"; `docs/domains/check-in.md` §"Current Check-in State": "derived, not stored").
- **Event-scoped authorization** via `requireEventPermission(ctx, { workspaceId, eventId,
  requiredKey })`, mirroring `0029`'s attendee mutations
  (`apps/api/src/modules/attendees/mutations/assign-item.ts`) and the assigned-item status
  helper (`apps/api/src/modules/attendees/helpers/assigned-item-status.ts`). All check-in
  and issuing permissions are event-scoped (`docs/domains/check-in.md` §"Permissions":
  "Check-in permissions are event-scoped").

## Data Model Changes

New enums (`packages/database/src/enums/`, re-exported from
`packages/database/src/enums/index.ts`; the `pgEnum`s themselves are declared in
`packages/database/src/schema/assigned-items.ts` per the locked plan; follow the
`pgEnum` + `as const` + derived-union pattern from `enums/attendees.ts`):

- `issue_source`: `check_in`, `internal`, `portal_download`, `briefing_page_download`
  (full canonical set stored — `docs/domains/items.md` §"Assigned Item Record",
  `docs/domains/check-in.md` §"Assigned Item Issuing Fields"). This spec writes only
  `check_in` (check-in path) and `internal` (attendee-detail path), mirroring `0029`'s
  forward-compatible enum-storage pattern.
- `issued_by_actor_type`: `user`, `system`, `partner_contact`. This spec writes only
  `user` (a person issues) and `system` (programmatic). `partner_contact` is stored for
  forward-compat with portal-download issuing.

New table `check_ins` (`packages/database/src/schema/check-ins.ts`):

- `id` (uuid pk), `workspace_id` (denormalized; matches event workspace), `event_id`
  (fk → events, ownership source, `onDelete: cascade`), `event_date_id` (nullable fk →
  event_dates, `onDelete: restrict`), `attendee_id` (fk → attendees, `onDelete: cascade`),
  `checked_in_at` (timestamptz), `checked_in_by_actor_type` / `checked_in_by_actor_id`
  (polymorphic actor, **no FK** — reuses the issuing actor pattern; a `user`-typed actor
  resolves at read time), `undone_at` (nullable timestamptz), `undone_by_actor_type` /
  `undone_by_actor_id` (polymorphic actor, **no FK**), `created_at`, `updated_at`.
  (WP-19 shipped polymorphic actor columns rather than the original `*_by_user_id` FKs.)
- **No `deleted_at`** — undo is `undone_at`, not soft-delete (`docs/domains/check-in.md`
  §"Undo Check-in"). Fields follow `docs/domains/check-in.md` §"Data Model Notes" →
  "Check-in Record".
- `workspace_id` and `event_id` are denormalized for scoping; `event_date_id` belonging to
  the same event as the attendee is validated in app code (the FK alone cannot enforce the
  same-event boundary), per `docs/domains/check-in.md` §"Event Date Boundary".
- Constraints/indexes:
  - Partial unique index `uniqueIndex(...).on(attendeeId).where(sql\`undone_at IS NULL\`)`
    enforcing one active check-in per attendee.
  - Index `(event_id, checked_in_at)` for per-event recent/count reads.
  - Index `(event_id, event_date_id, checked_in_at)` for date-scoped reads.

Modify existing table `assigned_items` (`packages/database/src/schema/assigned-items.ts`)
— **additive, nullable**:

- Add `issued_at` (timestamptz, nullable), `issued_by_actor_type`
  (`issued_by_actor_type` enum, nullable), `issued_by_actor_id` (uuid, nullable, **no FK**
  — polymorphic actor), `issue_source` (`issue_source` enum, nullable).
- Update the table's `0029` "reserved" comment: these four columns are now live; `order_id`
  (owned by `0032`) and `download_file_id` (deferred) remain reserved/not-added.
- Optional read index supporting the per-attendee issued tally: `(attendee_id, issued_at)`
  (evaluate against the actual repository query shape; the `0029` `(attendee_id,
  deleted_at)` index may already suffice).

Repositories (`packages/database/src/repositories/`, factory + data-access only, with
batch `listByEventIds` / `listByAttendeeIds` helpers for DataLoaders, per the
`assigned-items.repo.ts` / `attendees.repo.ts` model): new `check-ins.repo.ts`
(incl. an `activeForAttendee` read and the locking insert used by the check-in
transaction); extend `assigned-items.repo.ts` with issue / undo-issue writes and the
issued-tally read. Re-export the new schema from
`packages/database/src/schema/index.ts`. Migration via `pnpm db:generate` — additive, no
backfill (`issued_at IS NULL` = not issued; no `check_ins` rows = not checked in).

`@runsheet/validation`: add the four new permission keys to
`OPERATIONAL_EVENT_PERMISSION_KEYS`
(`packages/validation/src/operational-event-permissions.ts`) — the
`satisfies readonly PermissionKey[]` cross-check fails the build if the catalog and this
list diverge — and add Zod schemas (`checkInAttendeeInputSchema` with `eventDateId`, the
issue/undo-issue id-list schemas).

## API or Handler Changes

Extend the existing `apps/api/src/modules/attendees/` module (one resolver per file under
`mutations/`; entity-direct `Attendee!` returns; auth sequence mirroring
`mutations/assign-item.ts` and `helpers/assigned-item-status.ts`):

Mutations (one per file):

- `check-in-attendee.ts` — `checkInAttendee(attendeeId: ID!, input: CheckInAttendeeInput!): Attendee!`
  where `input CheckInAttendeeInput { eventDateId: ID }`.
- `undo-attendee-check-in.ts` — `undoAttendeeCheckIn(attendeeId: ID!): Attendee!`.
- `issue-assigned-item.ts` — `issueAssignedItem(assignedItemId: ID!): Attendee!`.
- `issue-assigned-items.ts` — `issueAssignedItems(assignedItemIds: [ID!]!): Attendee!`
  (grouped: operates on the explicit id list; the frontend resolves "issue remaining in
  group" → the concrete ids; skips ineligible rows and reports issued-vs-skipped counts).
- `undo-issue-assigned-item.ts` — `undoIssueAssignedItem(assignedItemId: ID!): Attendee!`.
- `undo-issue-assigned-items.ts` — `undoIssueAssignedItems(assignedItemIds: [ID!]!): Attendee!`.

Reuse `requireAttendeeForMutation` / `requireAssignedItemForMutation` for resolve +
ownership. Authorization sequence per resolver (mirroring `assign-item.ts`):
`requireAuth` → resolve + ownership (read `workspaceId`/`eventId` from the loaded
attendee/assigned-item record, never trust client args) → `requireEventPermission(ctx,
{ workspaceId, eventId, requiredKey })` → `assertEventEditable(event)` →
`parseInput(zodSchema, input)` → mutate + `recordActivity` in a single
`ctx.db.transaction(async ({ repos }) => …)`. Permission keys: check-in →
`checkin.perform`; undo-check-in → `checkin.undo`; issue / undo-issue → `item.issue`.

- **Check-in transaction** locks the attendee row, asserts no existing active check-in
  (named `CONFLICT` error, not a 500), validates the optional `event_date_id` is an event
  date of the **same event**, inserts the `check_ins` row, and records activity.
- **Grouped issue** operates on the explicit id list; deterministic selection order when
  the frontend expands a group is **oldest `created_at`, tiebreak `id`**. The mutation
  **skips** ineligible rows and reports issued-vs-skipped counts; single-issue **rejects**
  an ineligible row.
- **Attendee-detail issuing path asserts `issue_source = internal`** (the only source
  written from this surface).

Read surface — extend `apps/api/schema/attendee.schema.graphql` and field resolvers:

- `AssignedItem.issuedAt: DateTime`, `AssignedItem.issueSource: AssignedItemIssueSource`,
  `AssignedItem.issuedBy: User` (field resolver; gated by the existing item read
  permission; resolves a user only when `issued_by_actor_type = user`, else null).
- New `type CheckIn { id: ID!, checkedInAt: DateTime!, checkedInBy: User, eventDate: EventDate }`.
- `Attendee.activeCheckIn: CheckIn` (gated by `checkin.view`; null when no active record),
  resolved via a **new active-check-in DataLoader** (`apps/api/src/core/graphql/loaders/`).
- `Attendee.lifecycleStage: AttendeeLifecycleStage!` — derived enum
  (`PENDING|APPROVED|DECLINED|ISSUED|CHECKED_IN`) computed in a field resolver from
  `status` + `activeCheckIn` + the per-item issued tally (precedence in State Transitions).
- New GraphQL enum `AssignedItemIssueSource` mirroring the DB `issue_source` enum
  (`CHECK_IN`, `INTERNAL`, `PORTAL_DOWNLOAD`, `BRIEFING_PAGE_DOWNLOAD`) and
  `enum AttendeeLifecycleStage`.
- Both the raw signals (`activeCheckIn`, per-row `issuedAt`/`issueSource`) and the derived
  `lifecycleStage` are exposed, so the client does not re-implement precedence.

Register nothing new in `apps/api/src/modules/resolvers.ts` beyond the existing attendees
module composition (mutations added via the `satisfies Pick<MutationResolvers, …>` slice).
Run `pnpm codegen` after the SDL changes.

## Permissions

New event-scoped keys, added to
`apps/api/src/core/permissions/permissions.constants.ts` and to
`OPERATIONAL_EVENT_PERMISSION_KEYS`
(`packages/validation/src/operational-event-permissions.ts`):

- New `checkin` category: `checkin.view`, `checkin.perform`, `checkin.undo` — taken from
  `docs/domains/check-in.md` §"Suggested Check-in Permissions".
- New key `item.issue` in the existing `items` category
  (`docs/domains/items.md` §"Suggested Item Permissions" → "Future
  assigned-item/download permissions"). **`item.issue` gates both issue and undo-issue
  (revoke-issued).**

**Deviation recorded (see Decisions Applied + Open Questions):** the domain doc suggests a
separate `checkin.items.revoke_issued` key and `checkin.items.view` / `checkin.items.issue`
/ `checkin.related.view` / `checkin.activity.view`. This spec consolidates: issuing (both
directions) → `item.issue`; related/activity visibility in check-in ride existing
`attendee.related.view` / `attendee.activity.view`. The narrowing is intentional and made
visible per `docs/ai/CONVENTIONS.md` §"Source-of-Truth Precedence". The flat
`attendee.checkin` form is rejected (exists in no doc).

All four keys are added to `OPERATIONAL_EVENT_PERMISSION_KEYS` so the
`satisfies readonly PermissionKey[]` cross-check stays green. Update
`apps/api/src/core/permissions/permissions.constants.test.ts` counts (+4) and add to the
dashboard role-permission-editor allowlist so custom event roles can receive them.
`docs/domains/users-roles-and-permissions.md` is updated to list the new keys (tracked as a
doc-sync follow-up; this spec does not change permission **behavior** described there).

Seeded role assignment (`apps/api/src/core/permissions/roles.constants.ts`):

- **Workspace Owner / Admin:** all four (via the full catalog).
- **Event Manager:** `checkin.view`, `checkin.perform`, `checkin.undo`, `item.issue`.
- **Event Check-in Staff** (`checkin_staff`, currently only `event.view` + `attendee.view`):
  add `item.view`, `checkin.view`, `checkin.perform`, `checkin.undo`, `item.issue`.
- **Event Viewer:** `checkin.view` only.
- **Event Guestlist Manager** and the `item_assigner` role: **none** of the four.

Check-in/issuing activity is event activity, visible through the existing
`event.activity.view` + `attendee.activity.view` keys; no new feed key is added.

## Activity Log

New canonical activity types (added to `apps/api/src/core/activity/types.ts`
`activityTypeValues`; the dashboard switch in `activity-type-display.ts`; and
`apps/dashboard/src/modules/activity/lib/activity-format/attendees.ts`). Strings are
canonical per `docs/domains/activity.md` §"Check-in Activity" and §"assigned-item/download"
reserved list. Each is added **exactly once**:

- `checkin.performed`
- `checkin.undone`
- `assigned_item.issued`
- `assigned_item.issue_undone`

Do **not** re-add the existing `assigned_item.approved` / `declined` / `revoked` /
`restored` strings (owned by `0032` / `0029`). `assigned_item.issue_undone` is **distinct
from** `assigned_item.restored` (soft-delete restore) — undo-issue clears issuing state and
never touches `deleted_at`.

- `checkin.performed` metadata records the selected `event_date_id` when one is supplied to
  `checkInAttendee` (the date is captured as part of performing check-in, not as a separate
  selection event — see Open Questions Q3).
- `assigned_item.issued` metadata reuses the assigned-item snapshot shape +
  `issue_source` + (check-in path only) the selected event date under a **distinct key**
  (e.g. `issued_for_event_date_id`), per `docs/domains/check-in.md` §"Assigned Item Issuing
  Fields": "the selected `event_date_id` is recorded in activity metadata". It must pass
  `assertSafeActivityMetadata` (the `core/activity/metadata.ts` denylist — `/token/i`,
  `/hash/i`, `/secret/i`, `/url$/i`).
- Recorded via `core/activity/record.ts` inside the mutation transaction, with wrappers in
  `apps/api/src/modules/attendees/activity.ts`. Target type `attendee` (target id =
  attendee id).

**Deferred** to the future check-in-page spec (events with no surface here):
`checkin.opened`, `checkin.access_denied`, `checkin.search_performed`, and
`checkin.date_selected` — the last because date *selection/change* is an interactive
check-in-page action; at MVP check-in the date is recorded in `checkin.performed` metadata
(see Open Questions Q3). (`docs/domains/activity.md` §"Check-in Activity".)

## File Handling, If Relevant

- None. No `download_file_id` column is added and no downloadable item file is generated
  (deferred to the downloads/Briefing spec, per `docs/domains/items.md` §"Download File
  Fields"). Issuing here is manual/operational only.

## Token/Code Handling, If Relevant

- None. Check-in and issuing involve no tokens or codes. `issued_by_actor_id` is a plain
  identifier (not a secret) and is denylist-safe; the activity denylist remains the
  backstop against accidental token/hash metadata.

## Validation Rules

Check-in (`checkInAttendee`):

- Attendee must be **Approved**; Pending and Declined are rejected with a product-facing
  error (`docs/domains/check-in.md` §"Access Rules", §"Checking in an Attendee":
  "Pending attendees cannot be checked in in MVP", "Declined attendees are not
  check-in eligible").
- Attendee must have **no existing active check-in** → named `CONFLICT` error, never a 500
  (`docs/domains/check-in.md` §"Active Check-in").
- `event_date_id`, when given, must be an event date of the **same event** as the attendee
  (`docs/domains/check-in.md` §"Event Date Boundary").

Undo check-in (`undoAttendeeCheckIn`):

- Sets `undone_at` / `undone_by_user_id`; preserves the row. Re-check-in after undo is
  allowed (creates a new active record). Double-undo / no-active-record is handled
  **idempotently** (return the attendee, no duplicate activity).
- **Never clears `issued_at`** on any assigned item (`docs/domains/check-in.md`
  §"Undo Check-in").

Issue (`issueAssignedItem` / `issueAssignedItems`):

- Row must be **Approved**, `issued_at IS NULL`, and not declined / revoked / soft-deleted
  (`docs/domains/items.md` §"Issuing Non-Downloadable Items"; `docs/domains/check-in.md`
  §"Issuing One Assigned Item"). On success, sets `issued_at`, `issued_by_actor_type`,
  `issued_by_actor_id`, and `issue_source` (= `internal` on the attendee-detail path).
- Single-issue **rejects** an ineligible row; **grouped issue skips** ineligible rows and
  reports issued-vs-skipped counts (`docs/domains/check-in.md` §"Issue All Remaining":
  "the system should skip … pending, declined, revoked, already issued").
- Attendee-detail path asserts `issue_source = internal`.

Undo-issue (`undoIssueAssignedItem` / `undoIssueAssignedItems`):

- Requires the row to be **currently issued**; clears `issued_at` / `issued_by_*` /
  `issue_source` and records `assigned_item.issue_undone` (`docs/domains/check-in.md`
  §"Marking Issued Items as Not Issued": "explicit and logged", "should not delete assigned
  item rows"). Does **not** delete the row and does **not** touch the `check_ins` record.
  Re-issue after undo writes a fresh actor/timestamp.

All ownership/eligibility is enforced server-side at the resolver + DB-constraint level;
never rely on client validation.

## State Transitions

- **Check-in:** (no active record) → active record (`checkInAttendee`, requires attendee
  Approved + no active record + same-event date). Active → undone (`undoAttendeeCheckIn`).
  Undone → new active record (re-check-in). Undo never clears issuing state.
- **Issuing (per assigned-item row):** Approved + unissued → issued (`issueAssignedItem(s)`).
  Issued → unissued (`undoIssueAssignedItem(s)`), which never deletes the row and never
  touches `check_ins`. Issued state is independent of `check_ins` state in both directions.
- **Archived events:** all four mutations are rejected by `assertEventEditable`, but
  check-in and issued state stay **readable** (archived = read-only, not hidden) — the
  `activeCheckIn` / `lifecycleStage` / `issuedAt` read fields resolve normally (resolved,
  Open Questions Q2).

**Derived lifecycle precedence** (computed in the `lifecycleStage` field resolver; check-in
and issuing are independent so a checked-in attendee may have nothing issued and vice
versa):

1. `status = declined` ⇒ **Declined** (highest precedence).
2. `status = pending` ⇒ **Pending**.
3. Approved **and** has an active check-in ⇒ **Checked-in**.
4. Approved **and** all issuable rows issued ⇒ **Issued**.
5. Approved **and** partially issued ⇒ **Approved** tone, with "N of M issued" surfaced in
   the label/subline (not promoted to a distinct stage).
6. Approved otherwise ⇒ **Approved**.

This precedence derives stage only; it never writes `attendee.status` (`docs/domains/
attendees.md` §"Attendee Status": status stays pending/approved/declined; check-in and
issuing are separate).

## UI Notes

Frontend scope = **item issuing only**, plus a read-only derived lifecycle display. **No
check-in action UI** (explicitly out of scope). All work is on the existing `0029`
attendee-detail surface.

- The attendee-detail page uses its own simpler grouped model
  `apps/dashboard/src/modules/attendees/lib/attendee-detail-items.ts` (**not** the richer
  `assigned-items/` module). Add `issuedCount` / `issuableCount` to its group + allocation
  shapes, computed in the grouper.
- Issue affordances — issue-one, issue-remaining-in-group, undo-issue-one — attach to
  `apps/dashboard/src/modules/attendees/.../attendee-assigned-item-row.tsx` and
  `attendee-assigned-item-expanded-editor.tsx`. Extend the `AttendeeDetailItemEditing`
  capability with the new handlers + permission flags; use a **per-allocation busy key**
  (not a whole-group busy state). "Issue remaining" resolves the group → concrete ids and
  calls `issueAssignedItems`.
- **Derived lifecycle drives the header `StatusBadge`.** `STATUS_BADGE_TONE` and
  `STATUS_DOT` need a `checked-in` entry; `StatusCircle` already has issued/checked-in
  variants (color carries the distinction, no icons).
- **Undo-issue** uses `ConfirmDialog` with `tone=destructive` — it is a reversible,
  logged correction that never deletes the row (`docs/domains/check-in.md` §"Marking Issued
  Items as Not Issued").
- States to cover: loading, empty, all-issued (read-only), partial (issue-remaining),
  non-issuable (attendee not approved), read-only (viewer lacks `item.issue`), and the
  checked-in display (read-only).
- Copy is i18n keys; styling uses design-system tokens only. **No status-in-label pills.**
- Permission-aware affordances: issuing affordances hidden/disabled without `item.issue`;
  the lifecycle display requires `checkin.view` to show the checked-in state. Archived
  event ⇒ read-only. Mutations go through module `api/` hooks; failures surface via
  `toast.error` with `extractAppError`.

## Test Plan

Backend — pure / lightweight (`*.test.ts`):

- Issued predicate (`issued_at IS NULL` ⇒ not issued).
- Issue-eligibility predicate (approved + unissued + not declined/revoked/soft-deleted).
- Lifecycle-stage precedence table (all six branches, including partial-issued not
  promoted, and orthogonality of check-in vs. issuing).
- "Issue remaining" id-selection determinism (oldest `created_at`, tiebreak `id`).

Backend — DB/app-backed (`*.integration.test.ts`; needs `TEST_DATABASE_URL`):

- One-active invariant **plus concurrency race** → exactly one active record + named
  `CONFLICT` (both the partial unique index and the row lock exercised).
- Undo preserves the row + re-check-in after undo creates a new active record.
- Pending / Declined / soft-deleted-attendee check-in rejected.
- Same-event `event_date_id` enforced (positive + negative).
- Issuing sets `issued_*` only when eligible, with `issue_source = internal` **positively
  asserted** on the attendee-detail path.
- Grouped issue **skips** ineligible rows and reports the issued-vs-skipped counts.
- Undo-issue clears `issued_*` and records `assigned_item.issue_undone`.
- **Orthogonality in BOTH directions:** undo-check-in does not clear `issued_at`; undo-issue
  does not touch the `check_ins` record.
- **Forbidden-write-writes-nothing** per mutation (a rejected mutation persists no row /
  no partial state).
- `check_ins` workspace/event isolation (no cross-workspace/event leakage).
- Archived-event rejection for every mutation.
- Activity rows recorded with the correct types + denylist passes on the **exact** metadata
  shape (including `issued_for_event_date_id`).
- Permission enforcement per mutation (rejected without the required event-scoped key).

Dashboard — logic-only (`*.test.ts`):

- Issued / eligibility / precedence helpers and the view-model precedence
  (`attendee-detail-view-model.test.ts`).

Storybook:

- `attendee-detail-page-sample-data.ts` + `.stories.tsx` gain issued / checked-in display
  variants (issuing affordances + checked-in-display states; **no check-in action**).

No `*.test.tsx` (per the locked plan). Manual: issue one / issue remaining / undo-issue on
the attendee Items tab; verify the derived lifecycle badge for pending / approved /
partial-issued / all-issued / checked-in; verify read-only when the viewer lacks
`item.issue`; archived-event read-only.

## Open Questions

All four intake questions are **RESOLVED** (decisions below); none remain blocking task
planning. They are kept here as a decision record.

1. **Issuing-during-check-in UI (`issue_source = check_in`) — RESOLVED: no.** No
   issuing-during-check-in UI ships in `0035`; the attendee-detail mutation always records
   `issue_source = internal`. The `check_in` enum value and the check-in backend exist to
   support the future dedicated check-in page, which owns the `check_in` issue path.
2. **Archived-event check-in READ behavior — RESOLVED: read-only allowed.** Check-in and
   issued state remain **readable** on an archived event (archived = read-only, not hidden,
   consistent with the rest of the app), gated by the normal view permissions. Only the
   mutations reject, via `assertEventEditable`.
3. **`checkin.date_selected` trigger — RESOLVED: not emitted here.** `0035` does **not**
   emit `checkin.date_selected`; the selected `event_date_id` is recorded in
   `checkin.performed` metadata. `checkin.date_selected` is an interactive
   selection/change event and is deferred to the future check-in-page spec (so `0035` adds
   four activity strings, not five — see Activity Log).
4. **`item.issue`-gates-undo-issue deviation — RESOLVED: accepted for MVP.** A single
   `item.issue` key gates both issue and undo-issue (issue + correct-your-own-mistake is one
   operator capability). The doc-suggested `checkin.items.revoke_issued` is retained as a
   documented future seam if finer-grained control is needed. Recorded as a deliberate
   deviation from `docs/domains/check-in.md` per `docs/ai/CONVENTIONS.md` §"Source-of-Truth
   Precedence".

## Rollout/Migration Notes

- New `check_ins` table + new `issue_source` / `issued_by_actor_type` enums + additive
  `assigned_items` issuing columns via `pnpm db:generate`. **Additive, no backfill**
  (`issued_at IS NULL` = not issued; no `check_ins` rows = not checked in). Re-export schema
  from `packages/database/src/schema/index.ts` and enums from `enums/index.ts` before
  generating. Update the `assigned_items` "reserved" comment.
- New permission keys: extend the catalog (`checkin` category + `item.issue`) and
  `OPERATIONAL_EVENT_PERMISSION_KEYS`; assign to seeded roles; update
  `permissions.constants.test.ts` counts (+4); add to the dashboard role-permission-editor
  allowlist; sync `docs/domains/users-roles-and-permissions.md` (doc follow-up).
- New activity types: extend `activityTypeValues` with the four strings (each once); verify
  the `core/activity/metadata.ts` denylist still passes; mirror in the dashboard
  `activity-type-display.ts` switch and `activity-format/attendees.ts`.
- Run `pnpm codegen` (SDL), `pnpm typecheck`, `pnpm test` + `pnpm test:integration`
  (DB-backed; needs `TEST_DATABASE_URL`), and `pnpm verify` before shipping.
- **Coordination:**
  - **HARD serialization point with in-progress spec `0034`** on the shared attendee-detail
    files (view-model, items lib, item-row, expanded-editor, panels, sample-data, stories,
    `packages/i18n/.../attendees.ts`). The task plan must sequence `0035`'s frontend
    **after** `0034`, **not in parallel**.
  - `0032` boundary: `assigned_items.order_id` and the
    `assigned_item.approved`/`declined`/`revoked` activity strings are `0032`'s; `0035`
    touches none of them.
  - `0029`'s "future Check-in / Briefing specs" non-goal resolves to `0035` for the
    issuing/check-in columns and `checkin.*` activity (note only; do not edit `0029`).
- Depends on `0024` (event shell + route context), `0027` (items), and `0029`
  (attendees + `assigned_items` foundation + attendee-detail surface). The future
  check-in-page spec consumes this backend (check-in action UI, search, counts, recent
  check-ins, the deferred `checkin.opened`/`access_denied`/`search_performed` activity).
