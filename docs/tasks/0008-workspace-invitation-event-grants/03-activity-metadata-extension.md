# 03. Extend `workspace.member_invited` metadata with event_grants

## Goal

Record an `event_grants` array on the `workspace.member_invited`
activity row when an invitation carries event grants, per
[0008 §Activity Log](../../specs/0008-workspace-invitation-event-grants.md).
Ensure `event.membership_granted` is recorded **only for newly-created**
event memberships at accept time (no duplicates on idempotent-skip).

## Context

The `workspace.member_invited` row today stores
`{ email, role_id, expires_at }` (see
[apps/api/src/modules/workspaces/invitations/activity.ts](../../../apps/api/src/modules/workspaces/invitations/activity.ts)).
When the invite carries event grants, the row should additionally
store:

```json
{
  "event_grants": [
    { "event_id": "<event id>", "role_id": "<event role id>" }
  ]
}
```

Notably:

- Only `event_id` and `role_id` per element. No `granted_by`,
  `granted_at`, token, hash, URL, storage key, password, or secret.
- snake_case keys per
  [CONVENTIONS.md §Activity Conventions](../../ai/CONVENTIONS.md).
- Input order preserved — no canonical sort.
- Omitted entirely when the validated grants array is empty.

The validator returns grants shaped as
`{ eventId, roleId, grantedBy, grantedAt }` (camelCase, four fields).
The activity helper must **filter and convert** to the documented
two-field snake_case shape; do not pass the validator output through
verbatim.

## Dependencies

- Task 02 (validation + materialization tightening).
- 0001's canonical activity types.

## Scope

- Extend `recordWorkspaceMemberInvited` (in
  [activity.ts](../../../apps/api/src/modules/workspaces/invitations/activity.ts))
  to accept an optional
  `eventGrants?: ReadonlyArray<{ eventId: string; roleId: string }>`
  parameter.
- Inside the helper, when `eventGrants` is non-empty:
  - Map to `{ event_id, role_id }` per element (drop any other fields).
  - Preserve input order.
  - Include `event_grants` in the metadata.
- When `eventGrants` is empty or omitted, do **not** include the
  `event_grants` key.
- Update the invite mutation call site to pass the validated grants
  through. The invite mutation already has the validated grants in
  scope from `validateInvitationEventGrants`; extract only the
  `eventId` and `roleId` fields before passing.
- Verify the activity denylist in `apps/api/src/core/activity/metadata.ts`
  does not reject the new shape. No change expected.
- Confirm that the `event.membership_granted` write in
  `materializeInvitationEventGrants` is **outside** the unique-violation
  catch (so idempotent-skip does not produce a duplicate activity row).
  This may already be true from task 02; verify and update if not.

## Non-scope

- Per-grant invitation-time activity. The spec explicitly says no.
- Reordering or renaming existing keys.
- Adding a new activity type.

## Implementation Notes

- Per [operating-manual.md §4](../../dev/operating-manual.md), activity
  must be written inside the same transaction as the state change. The
  invite mutation already runs in a transaction; the helper call moves
  no further.
- Keep the helper signature small: append the optional `eventGrants`
  parameter to the existing input shape. Do not introduce a new
  helper.
- Metadata keys remain snake_case.

## Likely Files / Modules

- `apps/api/src/modules/workspaces/invitations/activity.ts`
- `apps/api/src/modules/workspaces/invitations/activity.test.ts` (new,
  pure unit test for the metadata shape)
- `apps/api/src/modules/workspaces/mutations/invite-workspace-member.ts`
- `apps/api/src/modules/workspaces/invitations/event-grants.ts` (verify
  the activity-write placement post-task-02)
- `apps/api/src/core/activity/metadata.ts` (review only — no edits
  expected; the denylist is structural, not per-key)

## Acceptance Criteria

- `workspace.member_invited` rows include `event_grants` when the
  invitation has grants, omit the key otherwise.
- The metadata shape exactly matches the spec:
  `{ event_id, role_id }`. No additional fields. snake_case keys.
- Order of grants in metadata matches the validated input order.
- The activity write commits inside the invite transaction.
- The activity denylist does not reject the new shape.
- `event.membership_granted` is written only for newly-created event
  memberships in the accept transaction; idempotent-skip does not
  produce a duplicate row.

## Test Expectations

- Co-located pure unit test (`activity.test.ts`) covering:
  - Empty grants → metadata has no `event_grants` key.
  - Non-empty grants → metadata has `event_grants` matching the
    documented shape; no extra fields; order preserved.
  - Snake-case enforcement: validator output with camelCase keys is
    correctly converted.
- Integration coverage lives in task 07.

## Permission / Security Notes

- Activity metadata never contains tokens, hashes, passwords, raw
  URLs, storage keys, cookies, or authorization headers. The new
  `event_grants` array carries only `event_id` and `role_id`, which are
  non-sensitive.

## Activity Logging Notes

- The new metadata extension is to the existing
  `workspace.member_invited` type — no new type.
- Acceptance metadata at accept time stays `event.membership_granted`
  per grant (already in the catalog), but only for newly-created
  memberships.

## Handoff Notes

- Task 07 verifies the integration end-to-end (both branches of
  metadata and the idempotency-without-duplicate-activity property).
