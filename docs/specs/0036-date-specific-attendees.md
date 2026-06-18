# Spec 0036 — Date-Specific Attendees

## Title

Link attendees to one or more event dates and scope item assignment to those dates.

## Status

shipped

Shipped via WP-04 (Verified 2026-06-18): date-specific attendees, the active-only
date-removal conflict check, and the sorted `dates_updated` activity metadata are live.
The legacy backfill migration was obsoleted when the owner reset migrations to a fresh
`0000` baseline (see Rollout/Migration Notes).

## Context

Runsheet events span multiple `event_dates` (build-up, show days, build-off), and each
date carries an `is_show_day` flag. Items can already be restricted to specific dates
(`items.applies_to_mode = specific_dates` + the `item_dates` join; `not_date_specific`
means the whole event). Attendees, however, had **no date scope** — every attendee was
implicitly attached to the whole event.

Operators need to record which dates an attendee actually attends (a one-day guest at a
multi-day festival, a build-up-only crew member, etc.) and have the item picker only offer
items that are valid for those dates. Competitors (organized.events, in2event) model this
as selecting one or more event dates per attendee.

`attendee_dates` defines when an attendee is expected or allowed to participate. It is
independent from item assignment, but item assignment may not reference a date outside the
attendee's selected dates.

## Goals

- An attendee can be linked to one or more event dates (no per-date attendee duplication).
- Attendee create/edit capture the selected dates.
- Existing attendees are safely backfilled to their event's show days.
- Item assignment is constrained so a date-pinned assigned item references a date the
  attendee actually attends.
- The dashboard create/edit flows let operators pick dates and filter assignable items to
  the selection.

## Non-Goals / Out of Scope

- Check-in date-scoping behavior (spec 0035 is not implemented; this spec only documents the
  forward direction in `docs/domains/check-in.md`).
- An `AttendeesFilter.eventDateIds` list filter (deferred until a consumer exists, e.g.
  check-in rosters / reporting).
- Order-portal (0033) / partner-order (0032) date selection — those flows are not yet built.
- Per-date custom-field requirements.
- Auto-revoking incompatible items when a date is removed (we block instead — see below).

## Product Docs Consulted

- `docs/product/core-flows.md` (attendee creation flow)
- `docs/product/glossary.md`

## Domain Docs Consulted

- `docs/domains/attendees.md`, `docs/domains/items.md`, `docs/domains/events.md`,
  `docs/domains/check-in.md`, `docs/domains/activity.md`

## Decisions Applied

- **Required-date rule:** `0` event dates → no attendee dates; **exactly 1** event date →
  auto-assign that date; **2+** event dates → require at least one selected date. Mirrors the
  item date model (`docs/domains/items.md` §"Event Date Scope") but, unlike items, an empty
  set is not a valid "all dates" wildcard once the event has dates.
- **Backfill:** existing attendees are linked to every `is_show_day = true` date; if the event
  has dates but no show day, they are linked to every event date (`docs/domains/events.md`
  §"Show Day"). Never inferred from assigned items.
- **Date-removal conflict:** blocking the save is the safe default
  (`docs/domains/attendees.md` Invariant: "Issued items must not be silently removed").

## Data Model Changes

New table `attendee_dates` (`packages/database/src/schema/attendee-dates.ts`), mirroring
`item_dates`:

- `id` (uuid pk), `workspace_id` (fk → workspaces, **cascade**),
  `attendee_id` (fk → attendees, **cascade**), `event_date_id` (fk → event_dates, **no
  cascade**), `created_at`.
- Unique index `(attendee_id, event_date_id)`; index `(event_date_id)`.
- `event_date_id` has no cascade so a single event-date deletion is gated by an explicit
  preflight (see API changes); full event deletion still cascades cleanly through the
  attendee cascade — identical to `item_dates`.

Migrations: `attendee_dates` is part of the fresh `0000` baseline (the owner reset the
migration history; see Rollout/Migration Notes). The originally-planned standalone
backfill migration is obsolete — a fresh `db:push`/`db:seed` database has no
un-backfilled legacy attendees.

Repository `packages/database/src/repositories/attendee-dates.repo.ts`:
`create`, `removeByAttendee`, `replaceForAttendee`, `createManyIgnoreConflicts` (seeding),
`listByAttendeeIds`, `listReferencesForEventDateIds`.

## API or Handler Changes

- SDL: `Attendee.eventDates: [EventDate!]!` (sorted `startsAt, name, id`);
  `CreateAttendeeInput.eventDateIds: [ID!]`; `UpdateAttendeeInput.eventDateIds: [ID!]`.
- `createAttendee`: resolves the selected dates via the shared helper
  `resolveAttendeeEventDateIds` and persists them in the same transaction.
- `updateAttendee`: omitting `eventDateIds` leaves dates unchanged; an explicit value (incl.
  `[]`) re-resolves. A set-equal target is a no-op. Removing a date that still has active
  assigned items pinned to it throws `ATTENDEE_DATE_HAS_ASSIGNED_ITEMS` with structured
  `details.conflicts` (`eventDateId`, `assignedItemId`, `itemId`, `itemName`).
- `assignItem` (`helpers/assign-eligibility.ts`): any non-null `event_date_id` must be one of
  the attendee's dates, regardless of item mode; `specific_dates` items additionally require
  the date to be in the item's dates. (`not_date_specific` items still take no date.)
- `removeEventDate`: blocked when **items or attendees** reference the date; the error
  `details` carries both `itemIds` and `attendeeIds`.
- Loader `eventDatesByAttendeeId` backs the `Attendee.eventDates` field.

Authorization: reuses `attendee.create` / `attendee.update`; no new permission key.

## Permissions

- `attendee.create` (event-scoped) — create with dates.
- `attendee.update` (event-scoped) — edit dates.
- `item.assign` — unchanged; the attendee-date guard is part of assignment eligibility.

## Activity Log

- `attendee.dates_updated` — recorded on an edit that changes the set, with sorted
  before/after id lists (`{ event_dates: { from, to } }`). Create records only
  `attendee.created` (dates are written silently, like custom-field values).

## Validation Rules

- `eventDateIds` is shape-validated in `@runsheet/validation` (UUIDs, bounded length); the
  per-event count rule and same-event membership live in `resolveAttendeeEventDateIds`.
- Selected dates must belong to the attendee's event.
- Multi-date events require ≥1 selected date; single-date events auto-assign; zero-date events
  resolve to `[]`.
- An item assigned with a date must use a date in the attendee's set (and, for date-specific
  items, in the item's set).

## State Transitions

- Date set is freely editable via `updateAttendee` by an actor with `attendee.update`, except a
  removal that would orphan an active assigned item (blocked).
- Guestlist moves, approve/decline, and soft-delete/restore leave the date set unchanged.

## UI Notes

- **Create pane:** a Dates section (reusing `EventDateSelectorMulti`). Zero-date events hide
  it; single-date events show a read-only chip and auto-assign; multi-date events pre-select
  nothing and block submit until ≥1 date is chosen. The staged item picker is filtered to the
  selected dates and is disabled with a "select dates first" hint while no date is selected.
- **Detail page:** the assign-item picker is constrained to the attendee's dates (eligible
  items + offered dates). A full inline date-editor on the overview is a follow-up; the API
  fully supports editing via `updateAttendee`.
- Conflict error (`ATTENDEE_DATE_HAS_ASSIGNED_ITEMS`) renders from `details.conflicts` so the
  operator can remove the named items first.

## Test Plan

- Unit: `resolveAttendeeEventDateIds` (count rule, dedupe, sort, reject-foreign); dashboard
  `eligible-items` date-overlap branches.
- Integration (`attendee-dates.integration.test.ts`): require ≥1 for multi-date; create with
  dates returns them sorted; reject a foreign date; edit + set no-op; block-on-conflict;
  assign-time date guard; non-date-specific assignable regardless; `removeEventDate` blocked by
  attendee references.
- Seeder: full `db:seed` is idempotent and links every attendee.

## Rollout/Migration Notes

- **Backfill obsolete (WP-04):** the legacy `attendee_dates` backfill is no longer part
  of the rollout. The owner reset the migration history to a fresh `0000` baseline
  (`db:reset` → `db:push` → `db:seed`), so there is no `0001→0006` legacy path with an
  empty `0006` no-op and no un-backfilled legacy attendees. The baseline schema includes
  `attendee_dates`; attendees are linked to show days (or all dates) at creation time.
- The create API **requires** `eventDateIds` for multi-date events; the dashboard always
  sends them. Other internal callers must supply dates for multi-date events (single-date and
  zero-date events resolve automatically).
