# 03. Backend `createEvent` mutation

## Spec Section

[0028 §API or Handler Changes](../../specs/0028-event-create-and-lifecycle.md),
[0028 §Activity Log](../../specs/0028-event-create-and-lifecycle.md).

## Goal

Replace the existing minimal `createEvent` implementation with the atomic setup transaction.

## Dependencies

- 02.
- Existing guestlist, item, item-date, item-guestlist, entitlement, and activity helpers.

## Scope

- Update `apps/api/schema/event.schema.graphql` so `CreateEventInput` is the setup payload.
- Keep root mutation name `createEvent(workspaceId: ID!, input: CreateEventInput!): Event!`.
- Update `apps/api/src/modules/events/mutations/create-event.ts`:
  - Enforce `event.create`.
  - Parse with `createEventInputSchema`.
  - Validate timezone with the existing helper.
  - Reject reserved/taken slug with existing typed errors.
  - Use one transaction and only transaction-scoped repos.
  - Lock workspace memberships and enforce active-event plan limits like the existing create flow.
  - Insert the event internally as `draft`.
  - Record `event.created`.
  - Insert dates in payload order and record `event.date_created`.
  - Insert guestlists in payload order using existing slug, code-prefix, uniqueness, and sort-order patterns; record `guestlist.created`.
  - Insert items and item joins from same-payload indices; omitted/empty guestlist indices write no item-guestlist rows.
  - Set event status to `active`.
  - Record `event.activated`.
  - Recompute limits per existing patterns.
  - Return the created event with `status: ACTIVE`.
- Update or add API integration tests for the setup create behavior.
- Run `pnpm codegen` after SDL changes.

## Non-scope

- Dashboard UI.
- Create-time event image upload.
- Copy from event.

## Acceptance Criteria

- Happy path creates event, dates, guestlists, items, item-date links, selected item-guestlist links, active status, and expected activity rows.
- Rollback test proves no partial rows remain after a reliable inner failure.
- Tests cover permission rejection, workspace isolation, reserved slug, taken slug, missing Show day, invalid timezone, out-of-range date index, duplicate date index, duplicate guestlist index, not-date-specific date joins, omitted/empty guestlist-index semantics, and existing activate path activity.

## Permission / Security Notes

`event.create` is the single permission key for the setup mutation; backend authorization and workspace isolation are mandatory.
