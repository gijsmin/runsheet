# 15. Tests and manual QA

## Spec Section

[0028 §Test Plan](../../specs/0028-event-create-and-lifecycle.md).

## Goal

Run focused tests and manual acceptance for the create flow and lifecycle actions.

## Dependencies

- 11, 12, 13.

## Scope

- Confirm validation tests cover the setup `createEventInputSchema`.
- Confirm dashboard helper tests cover readiness, overlaps, and payload mapping.
- Confirm API integration tests cover create transaction behavior and lifecycle activity.
- Manual QA:
  - Empty desktop matches `create-event.empty.png`.
  - Filled desktop matches `create-event.filled.png`.
  - Dates-validation desktop matches `create-event.dates-validation.png`.
  - Empty mobile matches `create-event.empty.mobile.png`.
  - Filled mobile matches `create-event.filled.mobile.png`.
  - Minimum create succeeds with name, one Show day, one guestlist, and zero items.
  - Specific-date item succeeds.
  - Not-date-specific item succeeds.
  - Omitted guestlist indices mean all guestlists.
  - Duplicate and remove actions are always visible.
  - Server validation failure preserves form state.
  - Success replace-navigates to `/$workspaceSlug/events/$slug`.
  - Creator has access after navigation.
  - Archive, restore, and delete lifecycle actions work.

## Acceptance Criteria

- Focused tests pass.
- Manual QA gaps are documented.
