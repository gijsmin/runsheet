# 08. Custom-field value, note, related-attendee, and assigned-item mutations

Status: **not started**

## Spec Section

[0029 §API or Handler Changes](../../specs/0029-attendees-custom-field-values-and-basic-item-assignment.md),
§Validation Rules, §State Transitions.

## Goal

Implement the sub-record mutations: custom-field values, notes, related attendees,
and the foundation-only assigned-items (assign/remove), with eligibility checks and
the assigned-items status boundary.

## Dependencies

- 03 (repos), 04 (permission keys + activity wrappers), 05 (SDL/types).

## Scope

One resolver per file under `apps/api/src/modules/attendees/mutations/`:

- `set-attendee-custom-field-values` — (`attendee.update`); validate each value with
  the new attendee-value validator against the **active** custom fields on the
  attendee's **current** guestlist; **reject a value for a field outside the current
  guestlist** (`INVALID_INPUT`); required active fields must have valid values;
  record `attendee.custom_field_value_updated` with `{ custom_field_id, changed: true }`
  (never the value contents).
- `add-attendee-note` / `update-attendee-note` / `delete-attendee-note` —
  (`attendee.notes.manage`); `body` 1–4000 trimmed; delete is soft (`deleted_at`);
  record `attendee.note_added` / `attendee.note_updated` (note body **never** in
  metadata).
- `add-related-attendee` / `remove-related-attendee` — (`attendee.related.manage`);
  `related_attendee_id` must be a **different** attendee in the **same event**;
  duplicate `(attendee_id, related_attendee_id)` rejected; `relation_type` optional,
  trimmed, and restricted to `attendeeRelationTypeKeys` (free-text labels rejected);
  record `attendee.related_added` / `attendee.related_removed`.
- `assign-item` — (`item.assign`); **quantity ≥ 1 expands to N rows**, each status
  `approved`; **eligibility:** item **not deleted** and in the **same event**, item
  **assignability scope includes attendees**, item **guestlist targeting allows the
  attendee's current guestlist**, and `event_date_id` (if present) respects the
  item's date scoping; record `assigned_item.created`.
- `remove-assigned-item` — (`item.assign`); soft-delete (`deleted_at`) of a
  not-yet-issued row owned by the attendee; record `assigned_item.removed`.

## Non-scope

- **Assigned-items boundary:** create only `approved` rows; remove = soft-delete;
  **never** emit or accept `pending` / `declined` / `revoked`, and **no** request /
  approval / revocation / issuing mutation in this spec.
- Attendee lifecycle mutations (Task 07); reads (Task 06).

## Implementation Notes

- Same authorization sequence as Task 07 (`requireAuth` → resolve → ownership chain
  → `requireEventPermission` → `assertEventEditable` → `parseInput` → mutate +
  `recordActivity`), all in one transaction for multi-row writes (set-values diff,
  quantity expansion).
- Ownership chain for values: value → attendee → event → workspace. For assigned
  items: attendee + item must resolve to the same event.
- Reuse the 0027 item record (assignability scope, guestlist targeting, date
  scoping) for the assign eligibility checks.

## Likely Files / Modules

- `apps/api/src/modules/attendees/mutations/{set-attendee-custom-field-values,add-attendee-note,update-attendee-note,delete-attendee-note,add-related-attendee,remove-related-attendee,assign-item,remove-assigned-item}.ts`.
- `apps/api/src/modules/attendees/helpers/{references,assertions}.ts`.

## Acceptance Criteria

- [ ] Set-values validates against active current-guestlist fields and rejects
      out-of-guestlist fields; required fields enforced.
- [ ] Notes add/update/delete (soft) work; body never enters activity metadata.
- [ ] Related add/remove enforces same-event + not-self + unique-pair.
- [ ] `assign-item` expands quantity to N `approved` rows and enforces the full
      eligibility set; `remove-assigned-item` soft-deletes.
- [ ] Assigned-items status boundary respected (no request/approval/revocation path).
- [ ] Activity recorded via Task 04 wrappers (safe metadata only).

## Test Expectations

- [ ] Covered in Task 15 (value validate/preserve/hide, notes lifecycle, related
      validation, assign eligibility (deleted/scope/guestlist-target/date) + remove,
      no-flow assertion, safe metadata).

## Validation

- [ ] `pnpm typecheck`
- [ ] `pnpm --filter @runsheet/api test` (+ `test:integration` where DB available)

## Permission / Security Notes

- Keys: `attendee.update` (values), `attendee.notes.manage`, `attendee.related.manage`,
  `item.assign`. Cross-workspace rejected with FORBIDDEN; archived events rejected.

## Activity Logging Notes

- Records `attendee.custom_field_value_updated`, `attendee.note_added/updated`,
  `attendee.related_added/removed`, `assigned_item.created/removed` — all with safe,
  free-text-free metadata.

## Handoff Notes

- Task 09 wires the dashboard mutation hooks; Tasks 11–13 surface these in the UI.
