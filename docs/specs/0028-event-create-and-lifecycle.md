# 0028 - Event Create and Lifecycle

## Status

shipped

Shipped: the atomic create-and-activate flow (event + dates + guestlists + items in one
transaction, returning an ACTIVE event), the lifecycle actions in the Settings danger
zone, and the per-item guestlist-targeting control (WP-16, Verified 2026-06-18) are all
live. The dead `CreateEventFormState.slug` form state was removed in WP-21. The canonical
status vocabulary is `draft`, `in review`, `approved`, `in progress`, `shipped`,
`deferred`, `archived`.

## Context

The Create Event flow uses the final v13 design at [docs/designs/templates/create-event.html](../designs/templates/create-event.html) plus five screenshots under [docs/designs/create-event/](../designs/create-event/), dated 2026-05-23:

- `create-event.empty.png`
- `create-event.filled.png`
- `create-event.dates-validation.png`
- `create-event.empty.mobile.png`
- `create-event.filled.mobile.png`

There is no `create-event.dates-validation.mobile.png` asset in the repo.

The product direction for this implementation is to replace the old minimal `createEvent` behavior during active development instead of keeping a legacy draft-only create path. `createEvent(workspaceId, input)` is now the atomic create-and-activate setup mutation.

Required to create an event from this entry point: event name, at least one date marked **Show day**, and at least one guestlist. Items are optional. Dates, guestlists, items, and the event itself are created in one transaction; the event commits as `status = active`, so the dashboard never exposes a create-draft state.

This spec also owns event lifecycle actions in the Danger zone section embedded at the bottom of Settings → General (rendered by `EventDangerZoneSection`). Archived-to-active UI uses `restoreEvent`, preserving `event.restored`. The existing `activateEvent` resolver remains a backend transition for internal or already-existing draft events and records `event.activated`; the create page does not expose activate UI.

## Goals

- Create Event page at `/$workspaceSlug/events/new` inside the existing app shell.
- Single page, single submit, no autosave.
- Replace `createEvent` with a full setup payload and atomic create-and-activate transaction.
- Create event dates, guestlists, optional items, item-date links, and item-guestlist links in the same transaction.
- Commit the created event as `ACTIVE`.
- Lifecycle actions for archive, restore, and delete rendered in the Danger zone section at the bottom of Settings → General, permission-gated and status-aware.

## Non-Goals / Out of Scope

- Draft creation or draft controls in the dashboard create flow.
- Multi-step create flow, overlays, or secondary create surfaces.
- Copying from an existing event. The UI may render a disabled/ghost affordance only.
- Create-time banner upload. Live `event_image` upload requires an existing `eventId`, so banner images are added after event creation through existing event settings.
- A competing edit surface for existing event details.
- Guestlist capacity, pricing, check-in behavior, briefing visibility, item bundling, allocation counters, per-date item limits, required/optional item flags, or approval logic.
- New permissions, tables, or migrations.

## Product Docs Consulted

- `docs/product/mvp.md`
- `docs/product/core-flows.md`
- `docs/designs/templates/create-event.html`
- `docs/designs/create-event/*.png`

## Domain Docs Consulted

- `docs/domains/events.md`
- `docs/domains/guestlists.md`
- `docs/domains/items.md`
- `docs/domains/activity.md`
- `docs/domains/files.md`
- `docs/ai/CONVENTIONS.md`

## Decisions Applied

- `createEvent` is the selected mutation name. No parallel setup mutation is added.
- The create resolver may insert the event as `draft` inside the transaction, but it must return an `ACTIVE` event and record `event.activated`.
- `event.activated` is canonical. It is emitted by the create transaction and by the existing `activateEvent` path.
- Archived-to-active UI calls `restoreEvent`, not `activateEvent`, so `event.restored` is preserved.
- `eventDateIndices: [Int!]` references positional indices in the same payload's `dates` array.
- `guestlistIndices: [Int!]` references positional indices in the same payload's `guestlists` array.
- Empty or omitted `guestlistIndices` means the item applies to all guestlists and writes no `item_guestlists` rows, matching the existing item-guestlist invariant.
- Duplicate `eventDateIndices` and duplicate `guestlistIndices` are rejected.
- `Copy from event` is deferred and disabled/ghost-only.
- Create-time event image upload is deferred because live file ownership requires an existing event.
- The Show day requirement is a Create Event v13 entry-point rule, not a global event table invariant.

## Data Model Changes

None.

The implementation uses existing `events`, `event_dates`, `guestlists`, `items`, `item_dates`, and `item_guestlists` tables. The existing `draft` event status remains available for internal or historical rows but is not surfaced by this create page.

## API or Handler Changes

Existing root mutation:

- `createEvent(workspaceId: ID!, input: CreateEventInput!): Event!`

`CreateEventInput` becomes the setup payload:

- `name: String!`, `description: String`, `location: String`, `timezone: String!`, `slug: String`
- `dates: [CreateEventSetupDateInput!]!`
- `guestlists: [CreateEventSetupGuestlistInput!]!`
- `items: [CreateEventSetupItemInput!]`

Nested input shapes:

- `CreateEventSetupDateInput`: `startsAt: DateTime!`, `endsAt: DateTime!`, `name: String`, `isShowDay: Boolean!`
- `CreateEventSetupGuestlistInput`: `name: String!`, `description: String`, `color: String`
- `CreateEventSetupItemInput`: `name: String!`, `description: String`, `category: ItemCategory!`, `appliesToMode: ItemAppliesToMode!`, `assignmentScope: ItemAssignmentScope`, `quantityLimitMode: ItemQuantityLimitMode`, `quantityLimit: Int`, `color: String`, `icon: String`, `eventDateIndices: [Int!]`, `guestlistIndices: [Int!]`

Resolver behavior:

- Enforce workspace-scoped `event.create`.
- Parse with `createEventInputSchema`.
- Validate timezone with the existing resolver helper.
- Reject reserved and taken slugs with existing typed errors.
- In one transaction:
  - Lock workspace memberships and enforce active-event plan limits like the existing create flow.
  - Create the event internally as `draft`.
  - Record `event.created`.
  - Insert dates in payload order and record `event.date_created` per row.
  - Insert guestlists in payload order using existing slug/code-prefix/sort-order patterns and record `guestlist.created` per row.
  - Insert items.
  - Insert item-date joins for `SPECIFIC_DATES`.
  - Insert item-guestlist joins only when `guestlistIndices` is non-empty.
  - Set the event to `active` using existing status-update semantics.
  - Record `event.activated`.
  - Recompute limits if the existing create/activate flow does.
- Throwing anywhere inside the transaction rolls back the event and all setup rows.
- Return the created event with `status: ACTIVE`.

Lifecycle mutations:

- Existing `archiveEvent`, `restoreEvent`, and `deleteEvent` are wired into the Danger zone section at the bottom of Settings → General (`EventDangerZoneSection`).
- No dashboard activate action is added for the create flow.

Dashboard documents and hooks:

- `apps/dashboard/src/graphql/mutations/create-event.ts`
- `apps/dashboard/src/graphql/mutations/archive-event.ts`
- `apps/dashboard/src/graphql/mutations/restore-event.ts`
- `apps/dashboard/src/graphql/mutations/delete-event.ts`
- `apps/dashboard/src/modules/events/api/use-create-event.ts`
- `apps/dashboard/src/modules/events/api/use-event-lifecycle.ts`

## Permissions

- `event.create` workspace-scoped permission gates the create transaction.
- The create transaction does not repeat `guestlist.create` or `item.create`; the created event's setup is part of the same `event.create` operation.
- `event.archive`, `event.restore`, and `event.delete` gate lifecycle actions.
- Frontend permission hiding is convenience only; backend checks remain mandatory.

## Activity Log

Activity types recorded:

- `event.created`
- `event.activated`
- `event.date_created`
- `guestlist.created`
- `item.created`
- `event.archived`
- `event.restored`
- `event.deleted`

Activity metadata follows the existing denylist: no raw tokens, hashes, credentials, storage keys, raw URLs, cookies, or authorization headers.

## File Handling, If Relevant

Create-time banner upload is deferred. Existing `event_image` uploads require an existing event and remain handled by the event settings image control after creation.

## Token/Code Handling, If Relevant

None.

## Validation Rules

Implemented by `createEventInputSchema` in `@runsheet/validation`:

- Event name is required, trimmed, 1-120 chars.
- Description is optional/null, trimmed, max 2000 chars.
- Location is optional/null, trimmed, max 255 chars.
- Timezone is required and non-empty; resolver validates runtime support.
- Slug is optional and uses the existing event slug schema.
- Dates array has at least one row.
- At least one date has `isShowDay = true`.
- Each date has `startsAt`, `endsAt`, optional `name`, and `endsAt > startsAt`.
- Guestlists array has at least one row and uses existing guestlist name, description, and color schemas.
- Items array is optional and may be empty.
- Item enum casing follows existing GraphQL input transforms.
- `SPECIFIC_DATES` requires a non-empty, valid, unique `eventDateIndices` list.
- `NOT_DATE_SPECIFIC` rejects non-empty `eventDateIndices`.
- `guestlistIndices` must be valid and unique when supplied; omitted/empty is accepted and means all guestlists.
- Date overlaps may be previewed as UI warnings, but the resolver rejects overlapping dates to preserve schedule invariants.

## State Transitions

- New create flow: no persisted user-visible draft state; returns `ACTIVE`.
- Existing lifecycle: active -> archived via `archiveEvent`; archived -> active via `restoreEvent`; delete uses the existing non-destructive delete behavior.
- Existing internal or historical draft rows can still use `activateEvent`; that path records `event.activated`.

## UI Notes

- Route: `apps/dashboard/src/routes/_app/$workspaceSlug/events/new.tsx`.
- Layout uses existing app shell and `SettingsPanel` composition.
- Sections in order:
  1. **Event basics**: name, internal description, location, timezone. Banner upload is deferred.
  2. **Dates**: required pill; empty copy "Add at least one Show day."; hint "Load-in, load-out, rehearsals and travel can be added too."; quick-add buttons for Show day, Load-in, Load-out, Rehearsal, Other.
  3. **Guestlists**: required pill; empty copy "Add at least one guestlist."; quick-add buttons for Guests, Crew, Artists, Press, Custom list, plus disabled/ghost Copy from event.
  4. **Items**: optional pill; empty copy "Add items if attendees need tickets, wristbands, vouchers, or passes."; hint "Items are optional and can be added later."; quick-add buttons for Ticket, Crew wristband, Meal voucher, Parking pass, Custom item, plus disabled/ghost Copy from event.
- Row duplicate and remove actions are always visible.
- Bottom footer is sticky, safe-area aware, and has readiness text plus Create event button.
- Readiness states are exactly `empty`, `basics`, `validation`, `dates`, `ready`, `items`.
- Readiness copy:
  - `empty`, `basics`: "Add an event name, one Show day, and one guestlist to create this event."
  - `validation`: "Fix the date issues above to create this event."
  - `dates`: "Add at least one guestlist to create this event."
  - `ready`, `items`: "Ready to create. Items can be changed later."
- Mobile is one column; rows become cards; touch targets are at least 44px.
- Lifecycle actions live in the Danger zone section embedded at the bottom of Settings → General (`EventDangerZoneSection`), not the `0024` shell header:
  - Active event: Archive with confirmation, Delete with confirmation.
  - Archived event: Restore with confirmation if required by project convention, Delete with confirmation.
  - Restore calls `restoreEvent`.
  - Actions are hidden when the viewer lacks permission. The Danger zone section itself renders nothing when the viewer holds no lifecycle permissions on the current event status.

## Test Plan

- Validation unit tests for all `createEventInputSchema` refinements.
- API integration tests for happy path, rollback, permissions, workspace isolation, reserved/taken slug, missing show day, invalid timezone, date index validation, guestlist index validation, all-guestlists semantics, not-date-specific item behavior, and existing `activateEvent` activity coverage.
- Dashboard pure helper tests for readiness, date overlaps, and payload building.
- Dashboard typecheck and GraphQL codegen after operation changes.
- Manual acceptance:
  - Empty, filled, and dates-validation desktop states match the design screenshots.
  - Empty and filled mobile states match the design screenshots.
  - Minimum create succeeds with name + one Show day + one guestlist + zero items.
  - `SPECIFIC_DATES` item targeting a date succeeds.
  - `NOT_DATE_SPECIFIC` item succeeds.
  - Omitted `guestlistIndices` writes zero `item_guestlists` rows.
  - Failure preserves form state.
  - Success replace-navigates to `/$workspaceSlug/events/$slug`.
  - Creator has access after navigation.
  - Lifecycle works and emits the expected activity types.

## Open Questions

None for the MVP implementation. Copy from event and create-time banner upload are deferred.

## Rollout/Migration Notes

- No data migration.
- Run `pnpm codegen`, `pnpm typecheck`, `pnpm test:all`, and `pnpm verify` before claiming complete.
