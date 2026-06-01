# 05. GraphQL SDL and codegen

Status: **not started**

## Spec Section

[0029 §API or Handler Changes](../../specs/0029-attendees-custom-field-values-and-basic-item-assignment.md)
(SDL), §Activity Log.

## Goal

Add the attendee SDL (types, enums, connection, inputs, queries, mutations),
including the activity-tab query decision, and run codegen.

## Dependencies

- 02 (enums + input shapes), 03 (table types for mappers).

## Scope

- New `apps/api/schema/attendee.schema.graphql`:
  - `type Attendee` — `id`, `event`, `guestlist`, `displayNumber`, **`displayId`**
    (resolver-derived `code_prefix-displayNumber`, never stored), `name`, `email`,
    `status`, `source`, `customFieldValues`, `notes`, `relatedAttendees`,
    `assignedItems`, `createdAt`, `updatedAt`. **Do not expose** `deleted_at` or any
    order/briefing marker.
  - `type AttendeeCustomFieldValue` (id, customField, value), `type AttendeeNote`
    (id, body, createdBy, timestamps), `type RelatedAttendee` (id, attendee,
    relationType), `type AssignedItem` (id, item, eventDate, status, createdAt) —
    **no issuing fields**.
  - `enum AttendeeStatus` (PENDING, APPROVED, DECLINED); `enum AttendeeSource`
    (INTERNAL, ORDER_PORTAL); `enum AssignedItemStatus` (PENDING, APPROVED, DECLINED,
    REVOKED).
  - `type AttendeeConnection`/`AttendeeEdge` (the connection exposes `totalCount: Int!`
    and **`groupCounts: [AttendeeStatusCount!]!`**) plus `type AttendeeStatusCount`
    (`status: AttendeeStatus!`, `count: Int!`); `input AttendeesFilter` (`guestlistId:
    ID`, `status: AttendeeStatus`, `search: String`, `includeDeleted: Boolean = false`).
    The `groupCounts` **resolver + repository `countByStatus`** are owned by Task 06a
    (facet counts: server-side `GROUP BY status`, excludes `status` from the filter).
  - Queries: `event.attendees(filter, first, after): AttendeeConnection!` (extend
    `Event`), `attendee(id: ID!): Attendee`, `attendeeByDisplayNumber(eventId: ID!,
    displayNumber: Int!): Attendee`.
  - **Activity-tab API (locked Task 01 decision):** add
    `attendeeActivity(attendeeId: ID!, first: Int, after: String): ActivityConnection!`
    (reuse the existing `ActivityConnection` from `activity.schema.graphql`). This
    is required because `workspaceActivity` has **no target filtering**; the
    Activity tab must not be stubbed in `0029`.
  - Inputs: `CreateAttendeeInput` (guestlistId, name, email, customFieldValues),
    `UpdateAttendeeInput` (patch), `SetAttendeeCustomFieldValuesInput`, note/related/
    assign inputs. **Inputs must not accept `source`, `order_id`/order linkage, or
    any portal-only field** (negative SDL/input tests in Task 15). Mutations **return
    the entity directly** (no payload wrapper), e.g. `createAttendee(eventId: ID!,
    input: CreateAttendeeInput!): Attendee!`, `approveAttendee(attendeeId: ID!):
    Attendee!`; errors are thrown `ApiError`s with `extensions.code`.
- Register the attendees module in `apps/api/src/modules/resolvers.ts`; run
  `pnpm codegen`.

## Non-scope

- Resolver/DataLoader implementations (Task 06), mutation logic (Tasks 07/08).
- Hand-editing generated artifacts (see policy below).

## Implementation Notes

- Mirror the `guestlist.schema.graphql` / `item.schema.graphql` module organization
  and the Relay `PageInfo`/edge pattern already in the repo.
- `displayId` is output-only and resolver-derived; never add a column for it.
- `attendeeActivity` is a real query, not an optional future surface. Its resolver
  is implemented in Task 06 against an activity-log target-feed repository helper
  and requires both `event.activity.view` and `attendee.activity.view`.
- **Generated-files policy:** generated GraphQL types are updated **only** by running
  the repo's codegen command — never hand-edit them. If codegen touches unrelated
  generated files, record it in the implementation handoff rather than manually
  pruning generated output.

## Likely Files / Modules

- `apps/api/schema/attendee.schema.graphql`.
- `apps/api/src/modules/resolvers.ts` (registration).
- Generated: `apps/api/generated/*` (via `pnpm codegen`; not hand-edited).

## Acceptance Criteria

- [ ] SDL defines the attendee types/enums/connection/filter/inputs/queries/mutations
      above; `displayId` present, `deleted_at`/order/briefing markers absent.
- [ ] `attendeeActivity(attendeeId, first, after)` is present in SDL and reuses
      `ActivityConnection`.
- [ ] Inputs reject `source`/order/portal fields.
- [ ] `pnpm codegen` regenerates artifacts; `pnpm codegen:check` clean.
- [ ] `pnpm typecheck` clean.

## Test Expectations

- [ ] Covered by Task 15 (negative SDL/input tests that `source`/order/portal fields
      are not acceptable; schema exposes no token/issuing fields).

## Validation

- [ ] `pnpm codegen`
- [ ] `pnpm codegen:check`
- [ ] `pnpm typecheck`

## Permission / Security Notes

- SDL only; authorization is enforced in resolvers (Task 06/07/08). Internal markers
  (`deleted_at`, future order link) are deliberately not exposed.

## Activity Logging Notes

- Adds the `attendeeActivity` read surface; recording is Tasks 07/08.

## Handoff Notes

- Task 06 implements the field resolvers/loaders/queries against these generated
  types; Tasks 07/08 implement the mutations; Task 09 builds gql.tada documents.
