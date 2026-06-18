# 0029 — Attendees, Custom Field Values and Basic Item Assignment

## Status

shipped

The canonical status vocabulary is `draft`, `in review`, `approved`, `in progress`,
`shipped`, `deferred`, `archived` (per `docs/ai/SPEC_TEMPLATE.md`). This spec is
`shipped` (the attendee foundation, custom-field values, and basic item assignment are
live). Two later slices renamed/extended pieces of it: WP-17 (0034) renamed the internal
"notes" feature to "remarks" end-to-end (table `attendee_remarks`, permission keys
`attendee.remarks.*`, labels), and 0035 (WP-19/WP-28) added check-in and item issuing.
Data-model prose below that still says `attendee_notes` predates the 0034 rename — see
0034 for the canonical remarks naming.

## Context

The attendee is the central operational record in Runsheet
(`docs/product/vision.md` §"Attendee"). The platform shell, event domain
(`0024`–`0028`), guestlists + custom-field **definitions** (`0026`), and item
**definitions** (`0027`) are shipped, but **no attendee data model exists yet**:
there is no `attendees`, `attendee_custom_field_values`, `attendee_notes`,
`related_attendees`, or `assigned_items` table in
`packages/database/src/schema/` (confirmed absent), no attendee SDL in
`apps/api/schema/`, and `apps/dashboard/src/routes/_app/$workspaceSlug/events/$eventSlug/attendees/index.tsx`
renders only an `EventSectionPlaceholder`. The custom-field definitions shipped
by `0026` capture nothing until attendee **values** exist; `0026` explicitly
deferred values to "the future Attendees spec"
(`docs/specs/0026-guestlists-and-custom-fields.md:36`, :48).

This spec introduces the attendee record and its directly-owned sub-records
(custom-field values, notes, related attendees) plus a **minimal, foundation-only**
`assigned_items` table for internal item assignment, across `packages/database`
(schema/enums/repositories), `apps/api` (module + SDL + resolvers), and
`apps/dashboard` (the attendees surface under the `0024` event shell).

Scope is deliberately tightened so this ships independently of Partners (`0030`),
Templates (`0031`), and Orders (`0032`). It covers **internal** attendee
management only. Briefing codes/rendering, check-in, item issuing, the order
portal, allocation, and order-driven review are out of scope and owned by later
specs.

## Goals

- New `attendees` table scoped to an event and placed in a guestlist, with a
  per-event `display_number`, core identity (`name`, optional `email`),
  lifecycle `status`, and soft-delete.
- New `attendee_custom_field_values` table storing per-attendee values for the
  guestlist's `0026` custom-field definitions, validated against each field's
  type/required/options.
- New `attendee_notes` and `related_attendees` tables for internal notes and
  same-event attendee relationships.
- New `assigned_items` table as a **foundation only**: internal assign/remove of
  individual item-unit rows, with the domain status set ready for later behavior.
  No issuing, no request lifecycle, no allocation.
- Per-event attendee CRUD plus status management (approve/decline),
  guestlist change, and soft-delete/restore, enforcing event-scoped permissions.
- Record attendee, value, note, related, and assigned-item activity.
- Replace the attendees placeholder with a list + detail surface under the
  `0024` event shell.

## Non-Goals / Out of Scope

- **Briefing codes and briefing rendering.** `attendees.md` lists
  `briefing_token_hash`, `briefing_last_opened_at`, `briefing_open_count` on the
  attendee record (`docs/domains/attendees.md` §"Data Model Notes"); this spec
  **does not add those columns and does not generate briefing codes**. The future
  Briefing Pages spec owns the briefing code lifecycle (generation, hashing,
  rotation, exposure) and adds the columns + backfills/lazily-generates codes for
  attendees created before it ships. (See Open Questions.)
- **Check-in** (records, undo, attendee-present state) — owned by `0035` (shipped
  WP-19/WP-28); not added by this spec.
- **Item issuing** (`issued_at`, `issued_by_*`, `issue_source`) — owned by `0035`
  (shipped). **Downloads** (`download_file_id`) — future Briefing spec.
- **Order portal submission** (`source = order_portal`, `attendee.submitted`) —
  `0033`.
- **Item request/approve/decline/revoke lifecycle and allocation** — `0032`
  (review) and future specs. `assigned_items` here is assign/remove only.
- **Order-driven review** of attendees/items — `0032`.
- **Reports / exports** — future Reports spec.
- Email-uniqueness enforcement (none in MVP per
  `docs/domains/attendees.md`); duplicate detection.
- Hard delete (`attendee.delete` as a destructive row removal) — administrative
  cleanup only, not an MVP product action.

## Product Docs Consulted

- `docs/product/mvp.md` (§"Attendees", §"Custom Fields", §"MVP Product Flows" Flow 5)
- `docs/product/core-flows.md`
- `docs/product/vision.md` (§"Attendee")

## Domain Docs Consulted

- `docs/domains/attendees.md` (attendee record, statuses, source, notes, related,
  custom-field values, display IDs, delete rules, permissions, activity)
- `docs/domains/custom-fields.md` (custom-field value record, validation,
  preservation on guestlist move)
- `docs/domains/items.md` (assigned-item row model, status lifecycle, assignment
  invariants)
- `docs/domains/guestlists.md` (guestlist ownership, `code_prefix` for display IDs)
- `docs/domains/activity.md` (canonical attendee/assigned-item activity strings,
  metadata denylist)
- `docs/ai/CONVENTIONS.md` (display-number derivation, soft-delete,
  permission naming, `workspace_id` denormalization, MVP-vs-future rule)

## Decisions Applied

- **Internal-only slice.** All attendees created by this spec have
  `source = internal`. Portal submission, `source = order_portal`,
  `attendee.submitted`, and order linkage are owned by `0032`/`0033`.
- **Attendee record fields** follow `docs/domains/attendees.md` §"Attendee
  Record" where this foundation slice has enough owning tables, minus the three
  briefing columns and `order_id` (see Non-Goals/Open Questions):
  `id`, `workspace_id`, `event_id`, `guestlist_id`, `source`,
  `display_number`, `name`, `email`, `status`, `created_by_user_id`,
  `updated_by_user_id`, `created_at`, `updated_at`, `deleted_at`.
- **Order linkage is deferred instead of a dangling FK slot.** The `orders` table
  does not exist yet, and adding nullable `order_id` columns with no FK repeats
  the same integrity risk as `guestlists.briefing_template_id` before `0031`.
  This spec does **not** add `attendees.order_id` or `assigned_items.order_id`.
  `0032` adds those columns and FKs together with the order write paths.
- **`display_number` is server-allocated, monotonic, and unique per event**
  (`docs/ai/CONVENTIONS.md` §"Display number"; `docs/domains/attendees.md`
  §"Attendee Identity and Display ID"). The rendered display ID
  (`guestlist.code_prefix` + `-` + `display_number`, e.g. `CRW-42`) is **derived
  at read time and never stored**; lookup parses on the last hyphen and resolves
  by `(event_id, display_number)`. No per-event numeric counter exists in the
  codebase today, so allocation uses an advisory transaction lock per event
  (modeled on the guestlist lock helper) and then selects
  `max(display_number) + 1` inside the create transaction. It must not use row
  count, because soft-deleted attendees must not cause number reuse. Moving an
  attendee between guestlists preserves `display_number` and changes only the
  rendered prefix.
- **Status enum is `pending`, `approved`, `declined`** (`docs/domains/attendees.md`
  §"Attendee Status Field"; "Draft is not part of the MVP attendee status model").
  There is **no attendee archive state**. Internal creation **defaults to
  `approved`** unless event/guestlist policy overrides (`docs/domains/attendees.md`
  §"Attendee Lifecycle"). Status is separate from check-in state (check-in is a
  future spec).
- **Soft-delete eligibility.** `attendee.delete` is a **soft-delete** (sets
  `deleted_at`; the row is preserved), allowed **only** for attendees with no
  meaningful history — no activity beyond creation, no assigned items, no order
  history, no check-in history (`docs/domains/attendees.md` §"Attendee Deletion").
  Attendees with history must be **Declined** instead. Hard delete is
  administrative cleanup only and is not an MVP product permission. `attendee.restore`
  is the inverse.
- **Custom-field values** use a value-per-(attendee, field) row
  (`docs/domains/attendees.md` §"Attendee Custom Field Value Record";
  `docs/domains/custom-fields.md` §"Custom Field Value Record"). `value` is
  stored as `jsonb` to preserve type information. Values are **preserved when an
  attendee moves between guestlists** and are **hidden (not deleted)** when a
  field is not in the attendee's current guestlist
  (`docs/domains/custom-fields.md` §"Custom Field Behavior"). The doc has a minor
  field-name conflict (`custom-fields.md` adds `created_by_actor_id` /
  `updated_by_actor_id`; `attendees.md` omits them). Because this spec has no
  portal actor, the conservative **`created_by_user_id` / `updated_by_user_id`**
  form is used; `0033` may revisit actor naming. (See Open Questions.)
- **`assigned_items` is a foundation table only.** It follows
  `docs/domains/items.md` §"Assigned Item Record" but ships **only the columns
  this slice needs**, with issuing/download columns deferred. The status enum
  stores the full domain set (`pending`, `approved`, `declined`, `revoked`) so
  later specs widen behavior **without a schema migration**, but this spec
  exercises only: internal assign creates a row with a **permission-aware default
  status** — `approved` when the assigner holds `item.approve`, else `pending`
  (WP-18; per `docs/domains/items.md` "Pending or Approved based on product rules") —
  and **remove = soft-delete** (`deleted_at`;
  `docs/domains/items.md` §"Removing Assigned Items": "revoking is usually safer
  than hard deletion"). Each assigned item is **one row = one unit**
  (`docs/domains/items.md` §"Assigned Item Invariants"); quantities are multiple
  rows. (See Open Questions on the minimal-subset interpretation.)
- **Event-scoped authorization.** All attendee/value/note/related/assigned-item
  permissions are event-scoped and evaluated through
  `requireEventPermission(ctx, { workspaceId, eventId, requiredKey })`
  (`apps/api/src/modules/events/helpers/permissions.ts`), which unions the
  workspace-role and event-membership permission sets.
- **Email is optional in this spec.** Core identity is `name` (required) + `email`
  (optional). `docs/product/mvp.md` says email is "required only when the
  guestlist requires it", but no `requires_email` flag exists on the `0026`
  guestlist model. This spec treats `email` as optional and validates format only
  when present; per-guestlist required-email enforcement is an Open Question.

## Data Model Changes

New enums (`packages/database/src/enums/attendees.ts`, re-exported from
`packages/database/src/enums/index.ts`; follow the `pgEnum` + `as const` values +
derived union pattern in `packages/database/src/enums/guestlists.ts`):

- `attendee_status`: `pending`, `approved`, `declined`.
- `attendee_source`: `internal`, `order_portal`. (Canonical MVP set per
  `docs/domains/attendees.md`; this spec only ever writes `internal`.)
- `assigned_item_status`: `pending`, `approved`, `declined`, `revoked`. (Full
  domain set stored now; this spec only sets `approved`.)

New table `attendees` (`packages/database/src/schema/attendees.ts`):

- `id` (uuid pk), `workspace_id` (denormalized; matches event workspace),
  `event_id` (fk → events, ownership source, `onDelete: cascade`), `guestlist_id`
  (fk → guestlists, `onDelete: restrict`), `source` (`attendee_source`, default
  `internal`), `display_number` (int, allocated server-side), `name` (text),
  `email` (text, nullable), `status` (`attendee_status`, default `approved`),
  `created_by_user_id` / `updated_by_user_id` (fk → users, `onDelete: set null`),
  `created_at`, `updated_at`, `deleted_at` (nullable).
- Constraints/indexes: unique `(event_id, display_number)`; index
  `(event_id, guestlist_id, status, deleted_at)` for listing/filtering; index
  `(event_id, deleted_at)`. Also add or confirm indexes supporting the **default
  grouped listing** order (`status → display_number → id`): evaluate an active-list
  index such as `(event_id, deleted_at, status, display_number, id)` and, where
  guestlist-filtered listing is common, `(event_id, guestlist_id, deleted_at, status,
  display_number, id)`; prefer a partial index on `deleted_at IS NULL` if the project
  already uses partial indexes. The final index choice should match the actual
  repository query shape.

New table `attendee_custom_field_values`
(`packages/database/src/schema/attendee-custom-field-values.ts`):

- `id` (uuid pk), `workspace_id`, `event_id` (denormalized), `attendee_id`
  (fk → attendees, `onDelete: cascade`), `custom_field_id` (fk → custom_fields,
  `onDelete: cascade`), `value` (jsonb), `created_by_user_id`,
  `updated_by_user_id`, `created_at`, `updated_at`.
- Constraints/indexes: unique `(attendee_id, custom_field_id)`; index
  `(custom_field_id)` for field-usage lookups.

New table `attendee_notes`
(`packages/database/src/schema/attendee-notes.ts`):

- `id`, `workspace_id`, `event_id`, `attendee_id` (fk → attendees,
  `onDelete: cascade`), `body` (text), `created_by_user_id`,
  `updated_by_user_id`, `created_at`, `updated_at`, `deleted_at` (nullable).
- Index `(attendee_id, deleted_at)`.

New table `related_attendees`
(`packages/database/src/schema/related-attendees.ts`):

- `id`, `workspace_id`, `event_id`, `attendee_id` (fk → attendees,
  `onDelete: cascade`), `related_attendee_id` (fk → attendees,
  `onDelete: cascade`), `relation_type` (text, nullable, controlled key, trimmed),
  `created_by_user_id`, `created_at`, `updated_at`. (No `deleted_at`; relations are added/removed per
  `docs/domains/attendees.md` §"Related Attendee Record".)
- Constraints/indexes: unique `(attendee_id, related_attendee_id)`; check
  `attendee_id <> related_attendee_id`. Both attendees must belong to the same
  event (resolver-enforced).

New table `assigned_items`
(`packages/database/src/schema/assigned-items.ts`) — **foundation only**:

- `id`, `workspace_id`, `event_id`, `attendee_id` (fk → attendees,
  `onDelete: cascade`), `item_id` (fk → items, `onDelete: restrict`),
  `event_date_id` (nullable fk → event_dates, `onDelete: restrict`), `status`
  (`assigned_item_status`, default `approved`), `created_by_user_id`,
  `created_at`, `updated_at`, `deleted_at` (nullable). `0032` adds order linkage.
- **Deferred columns (NOT added here):** `issued_at`, `issued_by_actor_type`,
  `issued_by_actor_id`, `issue_source`, `download_file_id` — owned by future
  Check-in/Briefing specs.
- Index `(attendee_id, deleted_at)`; index `(item_id, deleted_at)` for item
  usage lookups.

Repositories (`packages/database/src/repositories/`, factory + data-access only,
batch `listByEventIds` / `listByAttendeeIds` for DataLoaders, per the
`guestlists.repo.ts` model): `attendees.repo.ts` (incl. the advisory-lock +
`max(display_number) + 1` `nextDisplayNumberForEvent` helper),
`attendee-custom-field-values.repo.ts`, `attendee-notes.repo.ts`,
`related-attendees.repo.ts`, `assigned-items.repo.ts`. Re-export schema from
`packages/database/src/schema/index.ts`. Migration via `pnpm db:generate`.

`@runsheet/validation`: add the new permission keys to
`OPERATIONAL_EVENT_PERMISSION_KEYS`, and add Zod schemas
(`createAttendeeInputSchema`, `updateAttendeeInputSchema`,
`setAttendeeCustomFieldValuesInputSchema`, note/related/assign input schemas)
including the per-custom-field-type value validators (reusing the field-type
validation introduced in `0026`).

## API or Handler Changes

New module `apps/api/src/modules/attendees/` (folder-scoped; one resolver per
file; concern folders for values/notes/related/assigned-items), following the
`apps/api/src/modules/guestlists/` and `items/` layout:

- `module.ts`, `resolvers.ts` (slice composer with
  `satisfies Pick<MutationResolvers, AttendeeMutationKey>`), `mapper.ts`,
  `fields.ts`, `activity.ts`, `helpers/` (display-id rendering, value validation,
  ownership chain).
- Mutations (one per file under `mutations/`): `create-attendee.ts`,
  `update-attendee.ts`, `approve-attendee.ts`, `decline-attendee.ts`,
  `change-attendee-guestlist.ts`, `delete-attendee.ts` (soft), `restore-attendee.ts`,
  `set-attendee-custom-field-values.ts`, `add-attendee-note.ts`,
  `update-attendee-note.ts`, `delete-attendee-note.ts`, `add-related-attendee.ts`,
  `remove-related-attendee.ts`, `assign-item.ts`, `remove-assigned-item.ts`.
- Queries: attendees exposed as a **connection** on `Event`
  (`event.attendees(filter, first, after): AttendeeConnection!`) resolved via
  DataLoader + the Relay-style `PageInfo`/edge pattern already defined in
  `apps/api/schema/event.schema.graphql` / `activity.schema.graphql`; plus
  `attendee(id: ID!): Attendee` for direct lookup, and an
  `attendeeByDisplayNumber(eventId: ID!, displayNumber: Int!)` lookup to support
  the rendered display-ID search.
- Custom-field values, notes, related attendees, and assigned items are exposed
  as fields on `Attendee` resolved via DataLoaders
  (`apps/api/src/core/graphql/loaders/`): values-by-attendee, notes-by-attendee,
  related-by-attendee, assigned-items-by-attendee.
- All reads/writes go through `ctx.repos.*`; multi-row writes (create with
  display-number allocation, set-values diff) wrap in
  `ctx.db.transaction(async ({ repos }) => …)`.

SDL — new `apps/api/schema/attendee.schema.graphql`:

- `type Attendee` (id, event, guestlist, displayNumber, displayId, name, email,
  status, source, customFieldValues, notes, relatedAttendees, assignedItems,
  createdAt, updatedAt). `displayId` is a resolver-derived field
  (`code_prefix-displayNumber`), never stored. `deleted_at` and future order-link
  markers are NOT exposed (internal markers hidden, per operating-manual §5).
- `type AttendeeCustomFieldValue` (id, customField, value), `type AttendeeNote`
  (id, body, createdBy, createdAt, updatedAt), `type RelatedAttendee` (id,
  attendee, relationType), `type AssignedItem` (id, item, eventDate, status,
  createdAt). `AssignedItem` exposes no issuing fields in this spec.
- `enum AttendeeStatus` (PENDING, APPROVED, DECLINED); `enum AttendeeSource`
  (INTERNAL, ORDER_PORTAL); `enum AssignedItemStatus` (PENDING, APPROVED,
  DECLINED, REVOKED). `type AttendeeConnection`/`AttendeeEdge` — the connection
  exposes `totalCount: Int!` and `groupCounts: [AttendeeStatusCount!]!` alongside
  `edges`/`pageInfo` — plus `type AttendeeStatusCount` (`status: AttendeeStatus!`,
  `count: Int!`); and an `input AttendeesFilter` (`guestlistId: ID`, `status:
  AttendeeStatus`, `search: String`, `includeDeleted: Boolean = false`).
- Inputs: `CreateAttendeeInput` (guestlistId, name, email, customFieldValues),
  `UpdateAttendeeInput` (patch-style), `SetAttendeeCustomFieldValuesInput`,
  note/related/assign inputs. Mutations **return the entity directly** (e.g.
  `createAttendee(eventId: ID!, input: CreateAttendeeInput!): Attendee!`,
  `approveAttendee(attendeeId: ID!): Attendee!`), matching the no-payload-wrapper
  convention; errors are thrown `ApiError`s with `extensions.code`.

`AttendeeConnection.groupCounts` are **facet counts** for the active non-status filter
state — computed server-side via a repository `countByStatus` helper (`GROUP BY status`
+ `count()`), never from loaded/virtual rows. They respect event, workspace, guestlist,
search, deleted state, and `attendee.view`, and **exclude `status` from the filter** so
every status group's total stays visible under an active status filter. Zero-count
statuses MAY be omitted server-side; the dashboard fills the full ordered set. The rows
connection stays the source of truth for rendered rows (it MAY still apply
`filter.status`). The rows connection orders by status group
(`pending → approved → declined`), then `display_number`, then `id` (final
tie-breaker), and pagination stays deterministic under this ordering: use a
deterministic typed cursor — prefer the existing helpers in
`packages/database/src/cursor.ts`, extending them only if they cannot encode the
`(statusOrder, displayNumber, id)` tuple (the attendee repository may encode/decode it
locally otherwise).

Run `pnpm codegen` after SDL changes. Register the module in
`apps/api/src/modules/resolvers.ts` (the single composition point).

Authorization sequence (every resolver, mirroring
`apps/api/src/modules/guestlists/mutations/create-guestlist.ts`): `requireAuth`
→ resolve the event (and attendee/sub-record) → ownership-chain check (value →
attendee → event → workspace; assigned item → attendee + item same event) →
`requireEventPermission(ctx, { workspaceId, eventId, requiredKey })` →
`assertEventEditable(event)` for mutations → `parseInput(zodSchema, input)` →
mutate + `recordActivity` in the same `ctx.db.transaction`. Reads require
`attendee.view` (queries paused in the dashboard when the viewer lacks it; backend
remains authoritative).

## Permissions

New event-scoped keys (added to
`apps/api/src/core/permissions/permissions.constants.ts` under a new `attendees`
category, and to `OPERATIONAL_EVENT_PERMISSION_KEYS` in `@runsheet/validation`),
taken verbatim from `docs/domains/attendees.md` §"Permissions":

- `attendee.view`, `attendee.create`, `attendee.update`, `attendee.delete`
  (soft), `attendee.restore`, `attendee.approve`, `attendee.decline`,
  `attendee.change_guestlist`
- `attendee.remarks.view`, `attendee.remarks.manage`
- `attendee.related.view`, `attendee.related.manage`
- `attendee.activity.view`
- `item.assign` (gates internal assign **and** remove of not-yet-issued internal
  assignments, per `docs/domains/items.md` §"Item Assignment Permissions"; the
  broader `item.request`/`item.approve`/`item.decline`/`item.revoke`/`item.issue`
  keys belong to `0032`/Check-in)

`attendee.briefing.view` / `attendee.briefing.manage` are **not** added here (they
belong to the future Briefing spec). `attendee.delete` denotes soft-delete; hard
delete is not an MVP product permission.

Seeded role assignment (in `roles.constants.ts`, mirroring `0026`/`0027`):

- Workspace Owner / Admin: all attendee keys + `item.assign` through the catalog.
- Event Manager: all attendee keys + `item.assign`.
- Event Guestlist Manager: `attendee.view/create/update/change_guestlist`,
  `attendee.remarks.view/manage`, `attendee.related.view/manage`,
  `attendee.activity.view`, `item.assign`. Approve/decline/delete reserved to
  Event Manager / Workspace Owner / Workspace Admin.
- Event Viewer: `attendee.view`, `attendee.remarks.view`, `attendee.related.view`,
  `attendee.activity.view`.
- Event Check-in Staff: `attendee.view` here; `0035` (WP-19) additionally seeds
  `item.view`, `checkin.view/perform/undo`, and `item.issue`.

Attendee/value/note/related activity is event activity, visible through the
existing `event.activity.view` permission plus the domain `attendee.activity.view`
key; no separate feed key is added.

## Activity Log

New canonical activity types (added to `apps/api/src/core/activity/types.ts`
`activityTypeValues`; strings are canonical per `docs/domains/activity.md`
§"Attendee Activity", which reserves them for "the future Attendees spec"):

- `attendee.created`, `attendee.updated`, `attendee.approved`,
  `attendee.declined`, `attendee.moved_guestlist`, `attendee.deleted`,
  `attendee.restored`
- `attendee.note_added`, `attendee.note_updated`
- `attendee.related_added`, `attendee.related_removed`
- `attendee.custom_field_value_updated`
- `assigned_item.created`, `assigned_item.removed`

Recorded via `core/activity/record.ts` inside the mutation transaction, with
domain wrappers in `apps/api/src/modules/attendees/activity.ts`. Target type
`attendee` (target id = attendee id) for attendee/value/note/related/assigned-item
events.

**Attendee field auditing stores before/after values (amended 2026-06-04,
superseding the original "values never recorded" rule).** The safety mechanism is
now a per-field policy plus server-side read redaction, not omission:

- **Core fields** — `attendee.updated` records
  `{ name: { old_display_value, new_display_value }, email: { … } }`. These
  values are visible to anyone who can read the attendee, so the activity feed
  surfaces them to any viewer with `attendee.activity.view` (no redaction).
- **Custom fields** — `attendee.custom_field_value_updated` records a structured
  `{ audit: { field_id, field_label, field_type, audit_visibility, change_kind,
  old_display_value?, new_display_value? } }` object, governed by the field's
  `custom_fields.activity_audit_visibility` policy (`none` → no row;
  `field_only` → identity + `change_kind`, no values; `field_and_values` →
  display-safe values too). Default policy is `field_and_values`. Display values
  are display-safe: select/multi_select store option **labels** (never ids),
  checkbox `Yes`/`No`, date the stable `YYYY-MM-DD` string, number stringified.
- **Read redaction** — every activity feed (attendee target, workspace, member)
  strips `old/new_display_value` from custom-field rows (leaving the field
  identity + a `values_redacted` marker) unless the viewer has
  `guestlist.custom_fields.view` on the row's event. Note `body` is still never
  audited.

`attendee.moved_guestlist` records
`{ from_guestlist_id, to_guestlist_id, from_display_id, to_display_id }` so the
activity stays understandable after guestlist code-prefix changes. The
`core/activity/metadata.ts` denylist
(`/token/i`, `/hash/i`, `/secret/i`, `/url$/i`, etc.) remains the backstop;
never store tokens, hashes, or storage keys.

Explicitly **not** emitted here: `attendee.submitted` (portal → `0033`),
`attendee.briefing_opened` / `attendee.briefing_code_rotated` (future Briefing),
`checkin.*` (future Check-in), `assigned_item.requested/approved/declined/revoked/issued`
(`0032`/Check-in).

## File Handling, If Relevant

- None. Attendees hold no files in this spec. Downloadable assigned-item files
  (`download_file_id`, kind `downloadable_item_file`) are deferred to future
  Check-in/Briefing specs.

## Token/Code Handling, If Relevant

- None. **No briefing code is generated and no `briefing_token_hash` column is
  added** (see Non-Goals / Open Questions). `display_number` is a
  non-secret per-event ordinal, not a token; the rendered display ID is public
  and informational.

## Validation Rules

- `name`: required, trimmed, 1–120 chars.
- `email`: optional; when present, trimmed and validated as an email; not unique
  (no email uniqueness in MVP, per `docs/domains/attendees.md`). Per-guestlist
  required-email enforcement is deferred (Open Questions).
- `guestlistId` (create / `changeAttendeeGuestlist`): must reference a
  non-deleted guestlist in the **same event**; cross-event/cross-workspace or
  deleted guestlists rejected with `INVALID_INPUT`.
- Custom-field values: each value must target an **active** custom field on the
  attendee's **current** guestlist, validated against the field's type/options
  using the `0026` per-type validators. **Required active fields must have a valid
  value on create and on a guestlist move.** On the per-field **edit** path
  (`setAttendeeCustomFieldValues` / `updateAttendee`, used by the inline Overview
  editor), the required rule is change-aware: it only rejects **clearing a filled
  required field** — a required field that is *already empty* (e.g. the field was
  made required after the attendee was created) does **not** block edits to other
  fields, so an attendee can be completed progressively (amended 2026-06-05).
  Values for fields not on the current guestlist are preserved but hidden
  (`INVALID_INPUT` if a client submits a value for a field outside the current
  guestlist).
- `display_number`: server-allocated only; never client-supplied. Unique per
  event (DB constraint + advisory-lock allocation).
- `relation_type`: optional, trimmed, and restricted to the stable
  `attendeeRelationTypeKeys` vocabulary; free-text labels are rejected.
  `related_attendee_id` must be a different attendee in the same event;
  duplicate `(attendee_id, related_attendee_id)` rejected.
- Note `body`: required, trimmed, 1–4000 chars.
- Item assignment: `item_id` must be a non-deleted item in the same event;
  `event_date_id` (if present) must be an event date of the same event;
  assigning creates one row per unit (a `quantity` input ≥ 1 expands to N rows).
  Removing operates on a not-yet-issued assigned-item row owned by the attendee.
- `UpdateAttendeeInput` is patch-style: omitted fields unchanged; at least one
  field required; nullable `email` cleared with explicit null.
- Soft-delete is allowed only when the attendee has **no meaningful history**
  (no non-creation activity, no assigned items, no order-related history once
  `0032` exists, no check-in records); otherwise the mutation rejects with a
  product-facing error directing the user to Decline instead.
- All uniqueness/ownership enforced server-side at the DB constraint + resolver
  level; never rely on client validation.

## State Transitions

- Attendee status: `pending → approved` (`approveAttendee`), `pending → declined`
  (`declineAttendee`), `approved → declined` / `declined → approved` (re-decision
  by an authorized user). Internal create defaults to `approved`. Approve/decline
  are idempotent (re-approving an approved attendee returns the row and records no
  duplicate activity). There is **no** archived attendee state.
- Guestlist change (`changeAttendeeGuestlist`): preserves `display_number` and
  all custom-field values; values for fields absent in the new guestlist become
  hidden (not deleted); records `attendee.moved_guestlist`.
- Soft-delete: active → soft-deleted (`deleted_at` set) only when history-free;
  `restoreAttendee` clears `deleted_at`. Soft-deleted attendees are excluded from
  default lists.
- Assigned item: created with a permission-aware default status (`approved` when the
  assigner holds `item.approve`, else `pending`; WP-18); removed via soft-delete
  (`deleted_at`). The `declined`/`revoked` transitions are reserved for `0032`; issued
  state shipped in `0035`.
- Mutations under an archived event are rejected by the existing
  `assertEventEditable` shell/API rule.

## UI Notes

- Replace the placeholder at
  `apps/dashboard/src/routes/_app/$workspaceSlug/events/$eventSlug/attendees/index.tsx`
  with an event-scoped list + detail surface mounted under the `0024` shell,
  using the canonical event UUID from `EventProvider` route context (not the slug).
- Attendees are higher-volume and lifecycle-status-first, so use the **DataTable +
  drawer** infrastructure from
  `apps/dashboard/src/modules/workspaces/members/components/members-list-view.tsx`
  / `member-detail-drawer.tsx` (not the inline guestlist editor). Drive the detail
  drawer + tab via the concrete optional route file
  `apps/dashboard/src/routes/_app/$workspaceSlug/events/$eventSlug/attendees/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}.tsx`,
  with index/close behavior matching workspace members.
- Rows show the rendered display ID (`CRW-42`) in JetBrains Mono (per
  `packages/ui/CLAUDE.md`), name, guestlist, and lifecycle status via
  `StatusCircle`. No avatars in rows. Use DataTable behavior, but attendee row
  density follows the attendee-row design-system pattern (36px,
  status-first), not the larger members row. Search + guestlist/status filter via
  `WorkspaceListSearchAndTabs`; loading / empty / filtered-empty / error states
  via `DataTable.EmptyState` / `DataTable.ErrorState`.
- **Virtualized, status-grouped list.** The attendee list is virtualized — it must
  render 1,000+ attendees without mounting every row — using the **generic** `DataTable`
  virtualization + grouping capabilities (`packages/ui/src/data-table/`), not
  attendees-only logic and not `members-list-view.tsx`. The attendees module supplies
  **config only**: group by `attendee.status`; deterministic group order **pending →
  approved → declined**; translated status labels/icons (i18n keys passed as props,
  never inside DataTable); per-group counts from the connection's `groupCounts`; the
  36px status-first row renderer; row actions; active selection/drawer state.
- **Group counts are facet counts, not rendered-row counts.** Headers show the
  translated status label and the server-provided `groupCounts` value for the active
  **non-status** filter state. The rows connection remains the source of truth for which
  rows render; the dashboard shows **all configured status sections** (filling missing
  statuses with `0` in the fixed order) and must not infer row availability from counts.
  Status groups are **collapsible**; collapsing removes that group's child rows from the
  rendered model.
- **Virtualization + paginated loading compose.** Virtual rendering only avoids mounting
  loaded rows; the attendees module owns loading additional pages as the user nears the
  end of the loaded range, so the list is usable before every attendee is fetched.
  DataTable stays data-source agnostic (no GraphQL/cursors). Loading more, and
  opening/closing the drawer, must not reset scroll, collapsed-group state, active row,
  or drawer state; the virtualizer measurement cache + scroll reset only when the result
  set actually changes.
- **Grouped ordering + sort.** Group order applies first; the default attendee grouped
  sort is `statusOrder → displayNumber → id`. Any future per-column sort applies inside
  each group with `id` as the final tie-breaker and must preserve deterministic cursors.
  Selection, hover, active-row, and drawer-open state operate against **real attendee
  ids**, never virtual indexes. Opening a row updates the drawer route exactly like the
  members pattern; closing preserves scroll position and active filters.
- Drawer tabs (`DrawerTabLink`): **Overview** (name, email, guestlist, status,
  approve/decline actions, custom-field values rendered per the `0026` field types,
  and related attendees), **Items** (minimal assigned-items list + assign/remove;
  **no** issuing/allocation/check-in affordances), **Notes**, and **Activity**. This
  follows the 4-tab attendee detail design; `0029` does **not** add standalone
  Fields or Related tabs unless design sign-off amends the task plan first.
- Permission-aware affordances per action; when the viewer lacks `attendee.view`,
  show an access-limited state (not an empty list) and pause queries. Archived
  event ⇒ read-only. Mutations go through module `api/` hooks
  (`apps/dashboard/src/modules/attendees/api/`) with documents under
  `apps/dashboard/src/graphql/`; failures surface via `toast.error` with
  `extractAppError`. Copy is i18n keys; styling uses design-system tokens.
- Mobile/accessibility: drawer focus is trapped while open and returns to the
  triggering row/action on close; `DrawerTabLink` exposes current-tab ARIA state;
  destructive actions require confirmation; disabled/read-only affordances remain
  keyboard reachable with clear labels; the layout must fit the event shell's
  mobile swap without overlapping toolbar, filters, or drawer content; collapsible
  status-group headers are keyboard-operable, expose `aria-expanded`, carry an
  accessible label built from the group label, and do not move focus on toggle.

## Test Plan

- Backend unit (`*.test.ts`): display-ID rendering + last-hyphen parsing helper;
  custom-field value validators per type (reuse `0026` validators);
  soft-delete-eligibility predicate; assigned-item quantity-to-rows expansion.
- Backend integration (`*.integration.test.ts`):
  - Create attendee in a guestlist with required-field validation; `display_number`
    allocation is unique per event under concurrency (advisory-lock); same number
    may recur in a different event; never cross-workspace.
  - Approve/decline transitions and idempotency; default `approved` on internal
    create.
  - Custom-field values persist + validate; preserved across `changeAttendeeGuestlist`
    and hidden when the field is absent in the new guestlist; submitting a value
    for a field outside the current guestlist is rejected.
  - Notes add/update/soft-delete; related add/remove with same-event + self-link
    + duplicate rejection.
  - `assign-item` creates rows (one per unit; permission-aware default status —
    `approved` with `item.approve`, else `pending`), enforces item-same-event;
    `remove-assigned-item` soft-deletes.
  - Soft-delete blocked when the attendee has history (assigned item / activity);
    Decline path works instead; restore clears `deleted_at`.
  - **No `briefing_token_hash` column exists and no briefing code is generated**
    (assert schema + absence of any token output).
  - Permission enforcement: each query/mutation rejected without the required
    event-scoped key; ownership chain (value → attendee → event → workspace)
    verified; archived-event mutations rejected.
  - Activity rows recorded with correct types and **no free-text/secret metadata**.
  - `groupCounts` facet counts: computed server-side; respect event/guestlist/search/
    deleted/permissions; **exclude `status`** when grouping by status; the rows query
    still respects `filter.status` when set; a status with a `groupCounts` count but no
    currently loaded rows is handled; missing statuses are filled as `0` by the
    dashboard status-group config; grouped ordering (`status → display_number → id`)
    paginates deterministically.
- Dashboard logic-only (`*.test.ts`): display-ID formatter; value-form reducer;
  permission-affordance helper. No JSX/render tests.
- DataTable generic capabilities (`packages/ui`): grouped-rows flattening (group + row
  render model); collapse/expand toggles child-row presence; virtual-item key stability
  (real ids, never array index); group-header accessibility (keyboard toggle,
  `aria-expanded`, labeled); attendees status-group order `pending → approved →
  declined`; virtualization + paginated load-more preserves scroll, collapsed groups,
  active row, and drawer state. These require real package-level DataTable tests or
  Storybook interaction tests; a no-op `@runsheet/ui` test script is not sufficient.
- Manual: create/edit attendees; verify `CRW-42` display IDs and search by display
  ID; approve/decline; move guestlist (values preserved/hidden); notes; related;
  internal assign/remove items (no issue button present); soft-delete blocked with
  history; access-denied state without `attendee.view`; loading/empty/error states.
- Manual (scale): with **1,000+ attendees**, the list mounts only visible rows, is
  usable before all attendees are fetched, scrolls smoothly at stable 36px density,
  collapses/expands status groups, and preserves scroll on drawer open/close.

## Open Questions

- **Conflict / decision needed: briefing columns (deferred).**
  `docs/domains/attendees.md` and `docs/domains/briefing-pages.md` place
  `briefing_token_hash`, `briefing_last_opened_at`, `briefing_open_count` on the
  attendee record, but this spec omits them per the locked scope. Confirm the
  future Briefing Pages spec owns adding these columns and backfilling /
  lazily-generating codes for pre-existing attendees. (Recommended: lazy
  generation on first briefing-link request avoids a backfill.)
- **Custom-field value actor columns.** `custom-fields.md` adds
  `created_by_actor_id`/`updated_by_actor_id`; `attendees.md` omits them. This
  spec uses `*_by_user_id`. Confirm whether to pre-name them `*_by_actor_id` now
  for the future portal actor (`0033`) to avoid a rename.
- **Assigned-item minimal subset.** `items.md` gives the full
  `pending|approved|declined|revoked` enum and "Pending or Approved based on
  product rules" without prescribing the 0029 minimal subset. This spec sets
  internal assign → `approved`, remove → soft-delete. Confirm.
- **Per-guestlist required email.** `mvp.md` says email is required "when the
  guestlist requires it", but no `requires_email` flag exists on the `0026`
  guestlist model. This spec treats email as optional. Confirm whether a guestlist
  `requires_email` flag should be added (here or in a guestlist amendment).
- **Attendee plan limit.** `attendees_per_event` is a metered resource and
  `getAttendeeSoftLimitStatus` exists as a no-op stub
  (`apps/api/src/modules/billing/entitlements/get-attendee-soft-limit-status.ts`).
  This spec does not enforce it (soft limit). Confirm whether to surface a
  soft-limit warning now or defer.

## Rollout/Migration Notes

- New tables + enums via `pnpm db:generate`; additive, no backfill (no existing
  rows). Re-export from `packages/database/src/schema/index.ts` and
  `enums/index.ts` before generating.
- New permission keys: extend the catalog + `OPERATIONAL_EVENT_PERMISSION_KEYS`,
  assign to seeded roles, and add to the dashboard role-permission editor
  allowlist so custom event roles can receive them.
- New activity types: extend `activityTypeValues`; verify the
  `core/activity/metadata.ts` denylist still passes.
- Run `pnpm codegen` (SDL), `pnpm typecheck`, `pnpm test` + `pnpm test:integration`
  (DB-backed; needs `TEST_DATABASE_URL`), and `pnpm verify` before shipping.
- Depends on `0024` (event shell + route context), `0026` (guestlists +
  custom-field definitions/validators), `0027` (items, for `assigned_items`), and
  the events domain. `0032` later adds `attendees.order_id` /
  `assigned_items.order_id` columns with FKs plus the portal write path and widens
  `assigned_item` status usage; `0033` adds `source = order_portal` submission;
  the future Briefing spec adds the briefing columns.
