# 01. Spec finalization

## Status

Complete. The source spec was previously `approved`, reopened for the
`2026-05-24` product clarification, and re-approved after adding item-wide
quantity limits and guestlist targeting.

## Spec Section

[0027 §Status](../../specs/0027-items.md), §Approval Record,
§Decisions Applied, §Open Questions / Blockers.

## Goal

Resolve the implementation-affecting open questions in `0027` and align the
source docs so the rest of the task series is plan-stable. No application code,
schema, migration, generated artifact, or test implementation changes are part
of this task.

## Context

`0027` is a brand-new spec inserted to give Create Event v13 (`0028`) a real
items data model. The finalization pass resolved the original three explicit
open questions plus the additional blockers discovered while preparing the task
batch:

1. Description field at MVP.
2. Seeded role assignment.
3. `eventDateIds` vs `eventDateIndices` shape.
4. Reorder authorization.
5. Plan gates.
6. Domain-doc reconciliation for item definitions versus future assigned-item,
   downloadable, allocation, approval, issuing, portal, briefing, check-in, and
   reporting behavior.

## Dependencies

- None.

## Scope Completed

- [x] Moved the explicit open questions in `0027` to resolved decisions under
  §Decisions Applied.
- [x] Kept `items.description` in MVP as nullable trimmed text with a 500-char
  limit, editable in the drawer/detail surface.
- [x] Locked seeded role assignment:
  - Workspace Owner/Admin receive item keys through the permission catalog.
  - Event Manager receives all six item-definition keys.
  - Event Viewer receives `item.view`.
  - Guestlist Manager and Check-in Staff receive no item-definition management
    keys in `0027`.
- [x] Locked standalone API input shape: `CreateItemInput` and
  `UpdateItemInput` use `eventDateIds` only; `eventDateIndices` is reserved for
  `0028`'s nested create-event setup input.
- [x] Added dedicated reorder permission/activity: `item.reorder` and
  `item.reordered`.
- [x] Documented no item plan limit, plan feature, entitlement helper, or
  `FEATURE_NOT_AVAILABLE` behavior in `0027`.
- [x] Added `docs/domains/items.md` to the spec's Domain Docs Consulted list
  and documented `0027` as an item-definition-only slice.
- [x] Aligned related domain/product docs:
  - `docs/domains/items.md` now scopes assignment/download/issuing concepts as
    future relative to `0027`.
  - `docs/domains/users-roles-and-permissions.md` now promotes only the
    approved item-definition keys for this slice.
  - `docs/domains/activity.md` now lists current item-definition activity
    strings and leaves assigned-item/download activity future.
  - `docs/product/glossary.md` now distinguishes item definitions from future
    assigned/requested/issued/downloadable behavior.
- [x] Updated downstream task files whose instructions depended on the resolved
  decisions.

## 2026-05-24 Clarification Amendment

- [x] Verified the existing approved spec already covered event ownership.
- [x] Verified the existing approved spec already covered event-date
  availability through `eventDateIds` and `item_dates`.
- [x] Identified that optional item limits were explicitly out of scope in the
  prior approval.
- [x] Identified that guestlist targeting was missing from the prior approval.
- [x] Amended the spec and downstream task docs to add nullable item-wide
  `quantityLimit` / `quantity_limit` and same-event `guestlistIds` /
  `item_guestlists` targeting.
- [x] Human reviewer re-approved the amended spec on
  `2026-05-24T07:30:17Z`.

## Approval Gate Resolution

- [x] Event-date removal behavior for `specific_dates` items documented:
  referenced event dates cannot be removed while any `item_dates` row links to
  them, including rows for archived or soft-deleted item definitions.
- [x] Item sort/reorder lifecycle documented: create/restore append to the
  active list, archive does not renumber active siblings, unchanged reorder is a
  no-op and records no activity.
- [x] Exact `color` and `icon` validation documented: null/empty handling,
  max lengths, accepted patterns, and normalization.
- [x] Dashboard reorder scope documented: reorder UI ships in `0027` and is
  gated by `item.reorder`.
- [x] Required item activity metadata documented per mutation.
- [x] `0028` ownership documented: `eventDateIndices -> event_date_id` mapping
  belongs to `0028` and is resolved before item repository calls.
- [x] Related docs aligned:
  - `docs/domains/items.md` no longer treats downloadable as required
    `0027` initial item-definition data.
  - `docs/domains/events.md` lists the finalized `0027` item-definition keys.
  - `docs/tasks/0028-event-create-and-lifecycle/03-backend-mutation.md`
    describes resolving indices before repository calls.
  - `docs/tasks/0025-event-settings-and-memberships/` numbering references are
    aligned with `0026` Guestlists, `0027` Items, and `0028` Event Create.

## Non-scope

- Any code/schema/test implementation changes.
- Editing generated files or migrations.
- Approving the spec without explicit human review; this task records the
  explicit human approval supplied for the final gate.

## Implementation Notes

- Task 01 resolved the original content blockers and recorded human approval of
  `docs/specs/0027-items.md`.
- The `2026-05-24` clarification is a material schema/API amendment, so the
  source spec was re-approved before implementation continued.

## Likely Files / Modules

- `docs/specs/0027-items.md`.
- `docs/domains/items.md`.
- `docs/domains/users-roles-and-permissions.md`.
- `docs/domains/activity.md`.
- `docs/product/glossary.md`.
- Downstream task docs under `docs/tasks/0027-items/`.

## Acceptance Criteria

- [x] All three original open questions resolved.
- [x] Reorder authorization and no-plan-gate behavior resolved.
- [x] Affected source spec sections amended consistently.
- [x] Domain/product docs clearly separate `0027` item definitions from future
  assigned-item/download/issuing/allocation behavior.
- [x] No code/schema/test files changed.
- [x] Original approval-gate blockers resolved and source spec promoted to
  `approved`.
- [x] Amended source spec re-approved after adding item-wide quantity limits and
  guestlist targeting.

## Test Expectations

- None. This task is documentation-only.

## Permission / Security Notes

- Role-assignment resolution is explicit in the source spec.
- `item.reorder` is a dedicated event-scoped permission.
- Reads (`item(id)` and `Event.items`) require `item.view`; frontend guards are
  convenience only.
- Item operations have no plan/entitlement gate in `0027`.

## Activity Logging Notes

- Current 0027 activity strings are `item.created`, `item.updated`,
  `item.archived`, `item.restored`, and `item.reordered`.
- Assigned-item and download activity remain future.

## Approval Record

- Previous reviewer approval: the human reviewer explicitly approved promotion after
  final approval-blocker resolution.
- Approval date/time: `2026-05-23T21:05:24Z`
- Amendment re-approval date/time: `2026-05-24T07:30:17Z`
- Current status: `approved`
- Amendment: `2026-05-24` adds item-wide quantity limits and guestlist
  targeting.
- Approval gate: complete.

## Handoff Notes

- Tasks 02-10 reference the resolved decisions by name plus the `2026-05-24`
  clarification amendment.
- Task 02 validation follow-up is implemented. Task 03 may proceed; the current
  repository has the `0026` guestlist baseline needed by `item_guestlists`.
