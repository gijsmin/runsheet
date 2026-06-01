# 07. Attendee CRUD, status, guestlist-change, and soft-delete mutations

Status: **not started**

## Spec Section

[0029 §API or Handler Changes](../../specs/0029-attendees-custom-field-values-and-basic-item-assignment.md),
§State Transitions, §Validation Rules.

## Goal

Implement the attendee lifecycle mutations (one resolver per file) with the standard
authorization sequence, the display-number allocation transaction, and the
soft-delete history guard.

## Dependencies

- 03 (repos + allocator), 04 (permission keys + activity wrappers), 05 (SDL/types).

## Scope

One resolver per file under `apps/api/src/modules/attendees/mutations/`:

- `create-attendee` — `requireEventPermission(… attendee.create)`,
  `assertEventEditable`, `parseInput(createAttendeeInputSchema)`; inside
  `ctx.db.transaction`: `lockEventAttendees` → `nextDisplayNumberForEvent` →
  insert with `status` default `approved`, `source = internal`; record
  `attendee.created`.
- `update-attendee` — patch (`attendee.update`); record `attendee.updated`.
- `approve-attendee` / `decline-attendee` — (`attendee.approve` / `attendee.decline`);
  **idempotent** (re-approving an approved attendee returns the row and records no
  duplicate activity); record `attendee.approved` / `attendee.declined`.
- `change-attendee-guestlist` — (`attendee.change_guestlist`); guestlist must be a
  non-deleted guestlist in the **same event**; **preserves `display_number` and all
  custom-field values**, values for fields absent in the new guestlist become hidden
  (not deleted). **Per Task 01 decision (default): reject the move when the target
  guestlist's required active fields would be unsatisfied** (spec §Validation Rules);
  record `attendee.moved_guestlist` with `{ from_guestlist_id, to_guestlist_id,
  from_display_id, to_display_id }`.
- `delete-attendee` — soft-delete (`attendee.delete`); **history guard**: allowed
  only when the attendee has no meaningful history (no non-creation activity, no
  assigned items); otherwise reject with a product-facing error directing the user
  to **Decline** instead; record `attendee.deleted`.
- `restore-attendee` — (`attendee.restore`); clears `deleted_at`; **rejects when the
  attendee's guestlist or event is deleted/archived/not editable**; record
  `attendee.restored`.

## Non-scope

- Value/note/related/assigned-item mutations (Task 08); reads (Task 06).
- Hard delete (no product path); any `pending`-state transition for attendees beyond
  the defined approve/decline.

## Implementation Notes

- Authorization sequence on every resolver (mirroring
  `apps/api/src/modules/guestlists/mutations/create-guestlist.ts`): `requireAuth` →
  resolve event (+ attendee) → ownership-chain check → `requireEventPermission` →
  `assertEventEditable` (mutations) → `parseInput` → mutate + `recordActivity` in the
  same transaction.
- `source` is forced to `internal`; never read from input.
- Idempotent approve/decline guard: if already in the target status, return the row
  without writing activity.
- Multi-row writes (create with allocation, guestlist move with value hide) wrap in
  one `ctx.db.transaction(async ({ repos }) => …)`.

## Likely Files / Modules

- `apps/api/src/modules/attendees/mutations/{create-attendee,update-attendee,approve-attendee,decline-attendee,change-attendee-guestlist,delete-attendee,restore-attendee}.ts`.
- `apps/api/src/modules/attendees/helpers/{access,assertions}.ts`, `resolvers.ts`.

## Acceptance Criteria

- [ ] All seven mutations implemented, one per file, with the authorization sequence.
- [ ] Create allocates `display_number` via the advisory-lock transaction; default
      `approved`; `source = internal`.
- [ ] Approve/decline idempotent (no duplicate activity).
- [ ] Guestlist change preserves `display_number` + values, hides absent-field
      values, and rejects when target required fields are unsatisfied.
- [ ] Soft-delete blocked when history exists (directs to Decline); restore rejects
      on deleted/archived guestlist or event.
- [ ] Activity recorded for each via the Task 04 wrappers (safe metadata).

## Test Expectations

- [ ] Covered in Task 15 (create/validation, allocation concurrency, idempotency,
      move preserve/hide + required-field rejection, soft-delete matrix, restore
      constraints, permission + isolation + archived rejection).

## Validation

- [ ] `pnpm typecheck`
- [ ] `pnpm --filter @runsheet/api test` (+ `test:integration` where DB available)

## Permission / Security Notes

- Event-scoped keys: `attendee.create/update/approve/decline/change_guestlist/delete/
  restore`; cross-workspace rejected with FORBIDDEN; archived events rejected by
  `assertEventEditable`.

## Activity Logging Notes

- Records `attendee.created/updated/approved/declined/moved_guestlist/deleted/restored`
  with safe metadata only (no free-text name/email).

## Handoff Notes

- Task 08 follows the same authorization pattern for sub-records; Task 09 wires the
  dashboard mutation hooks.
