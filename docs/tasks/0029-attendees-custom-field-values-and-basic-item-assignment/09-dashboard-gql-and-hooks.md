# 09. Dashboard gql.tada documents and module hooks

Status: **not started**

## Spec Section

[0029 §UI Notes](../../specs/0029-attendees-custom-field-values-and-basic-item-assignment.md).

## Goal

Add the typed GraphQL documents and the module data/mutation hooks the attendee
surface consumes, plus the permission-affordance helpers (built on the task-04
permission constants).

## Dependencies

- 04 (permission constants), 05 (schema for gql.tada). Operations from 06/07/08 must
  exist before the matching documents typecheck.

## Scope

- gql.tada documents under `apps/dashboard/src/graphql/` (queries/mutations/fragments)
  for: `Event.attendees` connection + filter (including `totalCount`, `pageInfo`, and
  **`groupCounts { status count }`**), `attendee`, `attendeeByDisplayNumber`, the
  required `attendeeActivity`, and every mutation from Tasks 07/08.
- Module hooks under `apps/dashboard/src/modules/attendees/api/` wrapping those
  documents; mutation errors surface via `extractAppError` → `toast.error`. The list
  hook exposes rows, `pageInfo`, and `groupCounts`, and **owns paginated load-more**
  (fetch the next page via `pageInfo.endCursor` as the loaded range nears its end);
  DataTable stays data-source agnostic.
- **Permission-affordance helpers** (e.g. `canCreateAttendee`, `canApproveAttendee`,
  `canManageNotes`, …) follow the current dashboard pattern in
  `apps/dashboard/src/lib/permissions.ts`: define local string constants there,
  export small boolean helpers, and keep components free of hardcoded permission
  strings. A thin `modules/attendees/lib/permissions.ts` wrapper is allowed only if
  it composes those central helpers; do **not** introduce a new shared permission
  package.

## Non-scope

- Rendering the list/detail UI (Tasks 10–14). Backend remains authoritative; hooks
  pause queries when the viewer lacks `attendee.view` (wired in Task 10/14).

## Implementation Notes

- Mirror the gql.tada + hook pattern used by `apps/dashboard/src/modules/items/api/`
  and the members module; colocate fragments with usage.
- The display-ID search imports `formatAttendeeDisplayId` /
  `parseAttendeeDisplayId` from `@runsheet/validation` (Task 02). The frontend
  parses rendered IDs before calling `attendeeByDisplayNumber`, or passes search
  through the connection filter.

## Likely Files / Modules

- `apps/dashboard/src/graphql/{queries,mutations,fragments}/attendees*.ts`.
- `apps/dashboard/src/modules/attendees/api/*.ts`.
- `apps/dashboard/src/lib/permissions.ts` and optionally
  `apps/dashboard/src/modules/attendees/lib/permissions.ts` (affordance helpers).

## Acceptance Criteria

- [ ] gql.tada documents for all attendee queries + mutations typecheck against the
      generated schema.
- [ ] Module hooks expose load + mutate functions with toast/error handling.
- [ ] Permission-affordance helpers follow `apps/dashboard/src/lib/permissions.ts`;
      no hardcoded permission strings in attendee components.

## Test Expectations

- [ ] Covered in Task 15 dashboard logic tests (permission-affordance helpers).

## Validation

- [ ] `pnpm --filter @runsheet/dashboard typecheck`
- [ ] `pnpm codegen:check`

## Permission / Security Notes

- Affordance helpers gate UI only; the backend (Tasks 06/07/08) is authoritative.

## Activity Logging Notes

- None (client-side).

## Handoff Notes

- Tasks 10–14 consume these hooks and helpers.
