# 05. Enqueue Preference Enforcement

## Objective

Enforce configurable email preferences centrally in `enqueueEmail`
without requiring every caller to remember a separate preference check.

## Dependencies

- Task 02.
- Task 03.

## Files Likely Touched

- `apps/api/src/modules/email/outbox/enqueue.ts`
- `apps/api/src/modules/email/outbox/outbox.types.ts`
- `apps/api/src/modules/email/module.ts`
- Existing enqueue callers under:
  - `apps/api/src/modules/workspaces/**`
  - `apps/api/src/modules/auth/**`
  - any email helper modules found by `rg "enqueueEmail"`

## Steps

1. Add optional `recipientUserId` to `EnqueueEmailInput` or the
   top-level enqueue args.
2. Change `EnqueueEmailResult` to a union:
   - `{ status: "queued"; id: string; deduped: boolean }`
   - `{ status: "skipped"; reason: "preference_disabled" }`
3. Derive the stable email type from `args.input.templateKey`.
4. Lookup the catalog entry before rendering.
5. Mandatory entries bypass preference reads and enqueue as before.
6. Configurable entries require `recipientUserId`.
7. If configurable `recipientUserId` is missing, throw a programmer
   error before rendering or inserting.
8. For configurable entries, read the user's preference before rendering.
9. If disabled, return skipped and create no outbox row.
10. Update existing callers intentionally for the new result shape.
11. For workspace deactivation, pass each recipient member's user id.
12. For mandatory invitation/password/security flows, `recipientUserId`
    may be omitted or passed for metadata only; preferences must not
    block them.
13. Audit current send paths and update only existing callers. Do not add
    a new `system.workspace_ready` send path.

## Tests

Task 13 owns full backend coverage. Required cases:

- Disabled configurable email skips and creates no outbox row.
- Skipped send is not treated as delivery error or retry.
- Mandatory email does not read preferences and still enqueues with a
  stray disabled row.
- Configurable email without `recipientUserId` throws before render or
  insert.
- Existing mandatory callers still enqueue.

## Acceptance Criteria

- Preference enforcement is centralized in `enqueueEmail`.
- Existing callers compile with the new result union.
- Skips are explicit non-errors.
- No new send path is introduced.

## Non-Goals

- GraphQL preference writes.
- Unsubscribe route.
- Dashboard UI.
