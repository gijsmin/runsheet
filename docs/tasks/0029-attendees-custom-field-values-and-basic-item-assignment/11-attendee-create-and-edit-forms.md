# 11. Attendee create/edit forms and shared custom-field value editor

Status: **not started**

## Spec Section

[0029 §UI Notes](../../specs/0029-attendees-custom-field-values-and-basic-item-assignment.md),
§Validation Rules.

## Goal

Add the create and edit attendee forms, and build the shared custom-field value
editor that both these forms and the detail Overview content (Task 12) reuse.

## Design Reference

- **No dedicated create/edit design asset exists** (flagged in Task 01). Reuse
  existing dashboard form primitives (the guestlist detail form pattern) and document
  the chosen precedent; **invent no new visual pattern, custom pane, or avatar**.
- `docs/designs/attendees/components/QuickFields.html` informs the value-field layout.

## Dependencies

- 09 (hooks), 10 (surface shell). The shared field editor built here is consumed by
  Task 12.

## Scope

- Create + edit forms using the `WorkspacePaneBody`/`WorkspacePaneFooter` drawer-form
  pattern + React Hook Form + manual validation (mirroring
  `apps/dashboard/src/modules/guestlists/lib/guestlist-detail-form.ts`): fields are
  name (required), email (optional), guestlist (create), and custom-field values.
- **Shared custom-field value editor** (`modules/attendees/components/attendee-field-editor.tsx`
  + a form-state reducer): renders the 0026 field types (text/long_text/email/phone/
  number/date/select/multi_select/checkbox), enforces required-field validation
  against the attendee's current guestlist, and maps to/from
  `SetAttendeeCustomFieldValuesInput` / `CreateAttendeeInput.customFieldValues`.
- Server-error mapping back into the form (`extractAppError` → form errors / toast).

## Non-scope

- Detail tab routing (Task 12) — though Task 12 imports this editor.
- Issue/check-in/allocation affordances.

## Implementation Notes

- Build the field editor as a standalone component + reducer so Task 12 can mount it
  without duplication; this is why Task 12 depends on Task 11.
- Email cleared via explicit null on edit (patch semantics from Task 02 schema).

## Likely Files / Modules

- `apps/dashboard/src/modules/attendees/components/{attendee-create-form,attendee-edit-form,attendee-field-editor}.tsx`.
- `apps/dashboard/src/modules/attendees/lib/attendee-form-model.ts` (+ reducer).

## Acceptance Criteria

- [ ] Create + edit forms submit through the Task 09 hooks; cache invalidates;
      errors surface via toast/form.
- [ ] Shared field editor renders all 0026 field types and enforces required fields
      against the attendee's guestlist.
- [ ] Field editor is reusable (consumed by Task 12) with no duplication.
- [ ] No new visual pattern; precedent documented.

## Test Expectations

- [ ] Covered in Task 15 dashboard logic (value-form reducer; required/null/empty/
      select/multi-select behavior).

## Validation

- [ ] `pnpm --filter @runsheet/dashboard typecheck`
- [ ] `pnpm --filter @runsheet/dashboard test -- src/modules/attendees`

## Permission / Security Notes

- Create/edit affordances gated by `attendee.create`/`attendee.update` (Task 09
  helpers); backend authoritative.

## Activity Logging Notes

- None (client-side; server records `attendee.created`/`updated`/value-updated).

## Handoff Notes

- Task 12 mounts the shared field editor in the detail surface per the tab decision.
