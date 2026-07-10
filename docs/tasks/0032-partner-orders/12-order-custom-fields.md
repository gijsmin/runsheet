# 12. Order custom fields

## Objective

Give orders their own custom fields, UX-equivalent to attendee custom fields (spec Revision B):
event-scoped definitions (`order_custom_fields`), per-order values (`order_custom_field_values`), a
definition-management surface, and a value-set mutation the Overview tab (14) edits inline through
the shipped `EditableDetailRow` machinery.

## Source files & docs

- Spec §Revision B, §Data Model Changes (the two new tables — authoritative), §Validation Rules
  (Revision B), §API or Handler Changes (Revision B surfaces).
- [`packages/database/src/schema/custom-fields.ts`](../../../packages/database/src/schema/custom-fields.ts)
  and `attendee-custom-field-values.ts` — the shapes to mirror. **Do not widen these tables**: the
  guestlist-scoped table stays as-is (spec records why — `guestlist_id NOT NULL`, per-guestlist
  uniqueness, shipped 0026 config surfaces).
- `packages/database/src/enums/guestlists.ts` — `customFieldTypeValues` enum, **reused** for order
  field types (no second type enum).
- Attendee value-set mutation (`setAttendeeCustomFieldValues`) and its full-rebuild semantics — the
  contract to mirror.
- Guestlist custom-field settings surface (0026) — the definition-management UX precedent.

## Scope

1. **Tables + repos** (additive, `pnpm db:generate`):
   - `order_custom_fields`: `id`, `workspace_id`, `event_id` fk → events (`cascade`), `key`, `label`,
     `type` (`customFieldTypeValues`), `required` bool, `portal_editable` bool default false (0033
     seam; unused internally), `sort_order`, timestamps, `deleted_at`. Unique `(event_id, key)`.
   - `order_custom_field_values`: `id`, `workspace_id`, `event_id`, `order_id` fk → orders
     (`cascade`), `order_custom_field_id` fk (`restrict`), value storage mirroring
     `attendee_custom_field_values` exactly, timestamps. Unique `(order_id, order_custom_field_id)`.
   - `order-custom-fields.repo.ts`, `order-custom-field-values.repo.ts` in the factory.
2. **Definition CRUD** (event-scoped config): create/update/soft-delete/reorder mutations following
   the guestlist custom-field module's layout and validation (key format, label caps, select options
   if the attendee shape has them). Permission: same key family that gates guestlist field config
   (event settings management) — verify the exact key used by 0026 and reuse it; do **not** mint a
   new one.
3. **`set-order-custom-field-values.ts`**: full value-set rebuild (attendee pattern), gated
   `order.update`, blocked on `closed` orders, values validated against definition type; unknown or
   deleted field ids rejected. Records `order.updated` with
   `{ custom_field_values: { changed: [keys] } }` — never the values.
4. **SDL + codegen**: `OrderCustomField`, `Order.customFieldValues`, definition CRUD +
   value-set inputs/payloads; `pnpm codegen`.
5. **Definition-management UI**: an "Order fields" section on the event settings surface (sibling of
   the guestlist fields config, same list/form components where reusable). Value **editing** UI is 14.

## Out of scope

- Rendering/collecting order fields in the partner portal (0033 seam — `portal_editable` is stored,
  nothing more; the D10 coverage gate is untouched, it concerns guestlist attendee fields only).
- Inline value editing on the order detail page (14).
- Any change to guestlist-scoped `custom_fields` or attendee values.

## Implementation notes

- `required` means "partner must fill at submit" (0033), mirroring attendee required fields; internal
  edits may leave required fields empty while `draft` — do not add an internal-edit gate.
- Mirror the attendee value storage column-for-column so 14 can reuse `formatCustomFieldDisplay` /
  `buildCustomFieldValueSet`-style helpers with minimal adaptation.
- Soft-deleted definitions keep their values (restore-safe), are excluded from rendering and from the
  value-set rebuild — same behavior as the guestlist field lifecycle.

## Acceptance criteria

- [ ] Both tables match the spec shapes; unique constraints hold; migration additive and
      `pnpm db:check` clean.
- [ ] Definition CRUD enforces key/label/type validation and event scoping; reorder persists;
      soft delete hides the field without dropping values.
- [ ] Value-set mutation rebuilds atomically, validates types, rejects unknown/deleted ids, is
      blocked on closed orders, and records changed keys only.
- [ ] `Order.customFieldValues` resolves via DataLoader (no N+1); event settings shows the
      order-fields section, permission-gated like guestlist fields.
- [ ] Workspace isolation: cross-event field ids rejected on the value path.

## Tests

- **Integration:** definition CRUD matrix (duplicate key, bad type, cross-event); value rebuild
  (add/replace/clear; type mismatch rejects; deleted definition rejected; closed order rejected);
  isolation; activity metadata contains keys only.
- **Unit:** value validation per field type; rebuild diff helper.
- **Frontend logic-only (with the settings surface):** definition form validation states.

## Dependencies & order

- **Depends on:** shipped 02/05. **Blocks:** 14. Parallel with 11/13 (own lane: new tables + new
  module files only).

## Safety checks

- Backend permission checks on every resolver; values are order-scoped and workspace-isolated
  server-side.
- No field value ever enters activity metadata, exports, or logs (keys only).
- Never hand-edit migrations or generated GraphQL artifacts.
