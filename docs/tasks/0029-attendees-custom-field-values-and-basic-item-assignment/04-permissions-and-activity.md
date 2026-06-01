# 04. Permission catalog, seeded roles, role-scope allowlist, and activity types

Status: **not started**

## Spec Section

[0029 §Permissions](../../specs/0029-attendees-custom-field-values-and-basic-item-assignment.md),
§Activity Log.

## Goal

Expose the 14 new permission keys through the catalog, seeded roles, dashboard role
editor copy/category handling, and the dashboard event role-scope allowlist; and add
the 14 attendee/assigned-item activity types plus the domain activity wrappers
(safe metadata only).

## Dependencies

- 02 (the keys exist in `OPERATIONAL_EVENT_PERMISSION_KEYS`).

## Scope

- **Catalog** — add the 14 keys to
  `apps/api/src/core/permissions/permissions.constants.ts`: the 13 `attendee.*`
  keys under a new `attendees` category, and the **new** `item.assign` key under
  the existing `items` category. Existing item-definition keys stay unchanged.
  Use the permission names verbatim from `docs/domains/attendees.md`
  §"Permissions".
- **Seeded roles** — `apps/api/src/core/permissions/roles.constants.ts`, per spec
  §Permissions: Owner/Admin (all attendee keys + `item.assign` via the catalog);
  Event Manager (all attendee keys + `item.assign`); Event Guestlist Manager
  (`attendee.view/create/update/change_guestlist`, `attendee.notes.*`,
  `attendee.related.*`, `attendee.activity.view`, `item.assign`; approve/decline/
  delete reserved to Event Manager / Owner / Admin per the spec matrix); Event
  Viewer (`attendee.view`, `attendee.notes.view`, `attendee.related.view`,
  `attendee.activity.view`); Event Check-in Staff (`attendee.view` only in this
  spec).
- **Dashboard role-scope allowlist** — **add every new key to**
  `EVENT_ROLE_PERMISSION_KEYS` in
  `apps/dashboard/src/modules/workspaces/roles/lib/scope-aware-key-filter.ts` (today
  only `event.*` + item-definition keys). Without this, event custom roles cannot
  hold the attendee/`item.assign` keys. **Extend the existing helper; do not
  introduce a new permission abstraction.**
- **Dashboard role-editor copy + categories** — update the existing role editor
  surfaces instead of adding a new permission system:
  `apps/dashboard/src/modules/workspaces/roles/lib/permission-copy.ts`,
  `packages/i18n/src/locales/en/roles.ts`, category labels in
  `permission-draft-editor.tsx` and `roles-settings-table.tsx`, and the related
  tests/stories. Add labels/descriptions for every `attendee.*` key and
  `item.assign`; add translated category labels for `guestlists`, `items`, and
  `attendees` so the role editor does not fall back to raw category strings.
- **Activity types** — add the 14 strings to `apps/api/src/core/activity/types.ts`
  `activityTypeValues`: `attendee.created`, `attendee.updated`, `attendee.approved`,
  `attendee.declined`, `attendee.moved_guestlist`, `attendee.deleted`,
  `attendee.restored`, `attendee.note_added`, `attendee.note_updated`,
  `attendee.related_added`, `attendee.related_removed`,
  `attendee.custom_field_value_updated`, `assigned_item.created`,
  `assigned_item.removed`.
- **Domain activity wrappers** — `apps/api/src/modules/attendees/activity.ts`,
  recording via `core/activity/record.ts` with target type `attendee` (target id =
  attendee id) and the `{ field: { from, to } }` delta shape. **No free-text** name /
  email / note body / custom-field value contents in metadata — record
  `{ name: { changed: true } }`, `{ custom_field_id, changed: true }`, etc.
  `attendee.moved_guestlist` records `{ from_guestlist_id, to_guestlist_id,
  from_display_id, to_display_id }`.

## Non-scope

- Recording activity from mutations (that happens in Tasks 07/08, which call these
  wrappers); resolver permission enforcement (Tasks 06/07/08).
- **Not added:** `attendee.briefing.*` keys, hard-delete permission, `checkin.*`,
  `assigned_item.requested/approved/declined/revoked/issued`, `attendee.submitted`.

## Implementation Notes

- Mirror the 0026/0027 catalog + seed pattern exactly; the role-scope allowlist and
  role-editor copy/category edits are the easily-missed dashboard pieces. Add tests
  that the filter exposes the new keys for `EVENT` scope, permission copy covers the
  catalog, and category labels no longer fall back to raw `guestlists`/`items`/
  `attendees`.
- The `core/activity/metadata.ts` denylist (`/token/i`, `/hash/i`, `/secret/i`,
  `/url$/i`, …) must still pass for every new wrapper's metadata.

## Likely Files / Modules

- `apps/api/src/core/permissions/permissions.constants.ts`,
  `apps/api/src/core/permissions/roles.constants.ts`.
- `apps/dashboard/src/modules/workspaces/roles/lib/{scope-aware-key-filter,permission-copy}.ts`,
  `apps/dashboard/src/modules/workspaces/roles/components/{permission-draft-editor,roles-settings-table}.tsx`,
  `packages/i18n/src/locales/en/roles.ts`.
- `apps/api/src/core/activity/types.ts`,
  `apps/api/src/modules/attendees/activity.ts`.

## Acceptance Criteria

- [ ] 13 `attendee.*` keys in the catalog under `attendees`; `item.assign` under
      `items`.
- [ ] Keys assigned to seeded roles per the spec matrix.
- [ ] `EVENT_ROLE_PERMISSION_KEYS` extended with all new keys; event custom roles can
      hold them in the role editor.
- [ ] Role editor permission copy, i18n, category labels, summaries, and tests cover
      the new `attendees` category plus `item.assign`.
- [ ] 14 activity types in `activityTypeValues`.
- [ ] Domain activity wrappers exist with safe (no free-text/secret) metadata shapes.

## Test Expectations

- [ ] Test that the role-scope filter exposes the new keys for `EVENT` scope.
- [ ] Test that `permission-copy` covers the expanded catalog and category labels
      render translated labels for `guestlists`, `items`, and `attendees`.
- [ ] Test (here or Task 15) that each wrapper's metadata passes the activity
      metadata denylist and contains no free-text.

## Validation

- [ ] `pnpm typecheck`
- [ ] `pnpm test`

## Permission / Security Notes

- These keys are the authorization vocabulary for Tasks 06/07/08. Per-field read
  permissions (`attendee.notes.view`, `attendee.related.view`,
  `event.activity.view` + `attendee.activity.view`) are enforced in Task 06.

## Activity Logging Notes

- This task defines the types + wrappers; Tasks 07/08 invoke them inside mutation
  transactions.

## Handoff Notes

- Tasks 07/08 import the wrappers; Task 06 enforces the read keys; Task 09 dashboard
  helpers follow the current `apps/dashboard/src/lib/permissions.ts` pattern.
