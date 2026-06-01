# 09. Custom fields editor

## Spec Section

[0026 §UI Notes](../../specs/0026-guestlists-and-custom-fields.md),
§Validation Rules.

## Goal

Add the custom-fields editor sub-section inside the guestlist drawer: ordered field list, type-aware options editor, required/sticky/portal_editable toggles, reorder.

## Design Alignment Follow-up

The implementation exists, but the final approved dashboard design changed
after this task was written. The required source of truth is now
`docs/designs/event-settings-guestlists/`, especially `custom-fields.png` and
`edit-custom-field.png`. This follow-up replaces the old inline drawer
sub-section with the approved Custom fields tab and right-side add/edit field
drawer.

## Dependencies

- 08 (guestlist drawer container exists).

## Scope

- Custom fields tab: ordered field list, add/edit/archive/restore, archived toggle, dnd-kit reorder, and Move up / Move down fallback actions.
- Field row: shows drag handle, Field name, required asterisk, Field type badge, chips for Required, Pinned, Default, N options, Archived badge when applicable, and overflow menu.
- Field rows must not show field key, raw IDs, option stable values, or portal-editable.
- Add/edit drawer: right-side drawer matching `edit-custom-field.png`.
  - Add title: "Add field"; product-facing subtitle.
  - Edit title: "Edit field - {field name}"; product-facing subtitle.
  - Fields: Field name, Field type, Description, Required switch, Pin this field switch, Default value, and Options for select/multi-select.
  - Field type is disabled on edit with product-facing helper copy.
  - Footer exposes Archive field / Restore field as a secondary left action and Cancel / Save field on the right.
- Options editor: show option label inputs only. Stable `value` identifiers are generated/preserved in submitted payloads but hidden in the UI. Reordering changes only array order / `sortOrder`; duplicate labels are prevented; missing options for select/multi-select are rejected with product-facing copy.
- Default-value editor: enforce type-compatible defaults in the UI using the same rules as the API (`select`/`multi_select` values must exist in options; checkbox boolean; text-like defaults validate per type).
- Feature gating: if `hasFeature("customFields")` is false, existing fields remain visible to users with `guestlist.custom_fields.view`, but create/update/archive/restore/reorder controls are disabled and an upgrade prompt reusing the `0022` pattern is shown.
- Required vs Pinned are independent toggles (neither implies the other) per `docs/domains/custom-fields.md`; `sticky` remains the API/database field.
- Disable custom-field mutations and sorting when the user lacks manage permission, the event is archived, the selected guestlist is archived, or the custom-fields feature is unavailable.

## Non-scope

- Attendee values (out of scope per spec).
- Backend implementation (Tasks 02–06 own the API/database/permission work).

## Implementation Notes

- Use the approved design artifacts as the UI source of truth, then adapt to the existing Tailwind/shadcn-style component system.
- Drag-and-drop reorder uses dnd-kit (`DndContext`, `SortableContext`, `useSortable`, `PointerSensor`, `KeyboardSensor`, `sortableKeyboardCoordinates`) for custom fields and select/multi-select options.
- Field-type select is disabled on edit; show explanatory tooltip.
- Use `EventTimezoneSelect`-style combobox styling for the field-type select on create.
- Visible terminology is product-facing: Field name, Field type, Required, Pinned, Default value, Options, Archive field, Restore field. Avoid visible "Sticky", "Key", "Stable identifier", "Portal editable", `custom_field`, and raw IDs.

## Likely Files / Modules

- `apps/dashboard/src/modules/guestlists/components/custom-fields-editor.tsx`.
- `apps/dashboard/src/modules/guestlists/components/custom-field-row.tsx`.
- `apps/dashboard/src/modules/guestlists/components/custom-field-options-editor.tsx`.
- `apps/dashboard/src/modules/guestlists/lib/options-reducer.ts` (+ unit test).

## Acceptance Criteria

- Editor supports all nine field types (`text`, `long_text`, `email`, `phone`, `number`, `date`, `select`, `multi_select`, `checkbox`).
- Required/Pinned toggles work independently.
- Portal-editable controls are not visible in this MVP screen.
- Field keys and option stable values are not visible in rows or forms.
- Options editor preserves stable values across label renames while showing label inputs only.
- Reorder updates sort_order via the backend mutation.
- Feature gating preserves read-only visibility when `customFields` feature is missing and disables mutation controls with an upgrade prompt.
- Archived guestlist and archived event states disable all custom-field mutation controls.

## Test Expectations

- Logic-only unit tests for `options-reducer`, option label duplicate validation, type-locked-after-create flag, and custom-field dirty-state/default-value validation helpers.

## Permission / Security Notes

- Gated by `guestlist.custom_fields.view` (read) + `guestlist.custom_fields.manage` (write).
- Key frozen on update; type immutable; enforced server-side.

## Activity Logging Notes

- Server-side via Task 05/06.

## Handoff Notes

- Task 10 integration tests cover options validation + key freezing.
