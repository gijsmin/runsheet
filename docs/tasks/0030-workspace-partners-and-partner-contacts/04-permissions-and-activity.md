# 04. Permission catalog, seeded roles, and activity types

Status: **not started**

## Spec Section

[0030 §Permissions](../../specs/0030-workspace-partners-and-partner-contacts.md), §Activity Log,
§Rollout/Migration Notes.

## Goal

Expose the 11 **workspace-scoped** `partner.*` permission keys through the catalog, seed them
**conservatively** (Owner + Admin only), and add the 7 partner/partner-contact activity types plus
the domain activity wrappers (safe metadata only). No resolver enforcement here.

## Dependencies

- 02 (enum/value decisions). (Independent of 03.)

## Scope

- **Catalog** — add the 11 keys to `apps/api/src/core/permissions/permissions.constants.ts` under a
  **new `partners` category** (the dashboard role editor reads the catalog by category):
  `partner.view`, `partner.create`, `partner.update`, `partner.archive`, `partner.restore`,
  `partner.contacts.view`, `partner.contacts.create`, `partner.contacts.update`,
  `partner.contacts.archive`, `partner.contacts.restore`, `partner.activity.view`.
  - **Do NOT add any `partner.*` key to `OPERATIONAL_EVENT_PERMISSION_KEYS`
    (`packages/validation/src/operational-event-permissions.ts`) or to the dashboard
    `EVENT_ROLE_PERMISSION_KEYS` (`scope-aware-key-filter.ts`).** Partner keys are workspace-scoped
    only. (Verified: the dashboard role editor allows every catalog key for `WORKSPACE` scope and
    manually filters only `EVENT` scope. The API has `ASSIGNABLE_WORKSPACE_PERMISSIONS`, but it is
    derived from `PERMISSION_KEYS` minus owner-only workspace lifecycle keys, so there is no
    partner-specific workspace allowlist to update.)
  - `partner.delete` / `partner.contacts.delete` (hard delete) are **not** added (administrative
    only).
- **Seeded roles** — `apps/api/src/core/permissions/roles.constants.ts`. **Default: Owner + Admin
  only.** Owner already receives `ALL_PERMISSION_KEYS`; Admin receives all keys except 6
  (`workspace.roles.*`, `workspace.deactivate`, `workspace.restore`, `workspace.billing.*`) — verify
  none of those exclusions touch `partner.*`, so Owner + Admin pick up the partner keys
  automatically. **Grant no partner keys to Event Creator / Guestlist Manager / Check-in Staff /
  Viewer** unless Task 01 explicitly approved it (record the approval reference if so). Do not invent
  a broad grant.
- **Activity types** — add the 7 strings to `apps/api/src/core/activity/types.ts` `activityTypeValues`:
  `partner.created`, `partner.updated`, `partner.archived`, `partner.restored`,
  `partner_contact.created`, `partner_contact.updated`, `partner_contact.archived`. Do **not** add
  `partner.deleted` / `partner_contact.removed` (reserved for future). The activity **actor enum
  stays `["user","system"]`** (no partner-contact actor).
- **Domain activity wrappers** — `apps/api/src/modules/partners/activity.ts`, recording via
  `core/activity/record.ts` with target type `partner` (target id = partner id; contact events carry
  the contact id in metadata). Workspace-scoped (no `eventId`).
  - **Metadata is safe-only.** Bounded deltas (`type`, `status`, `is_primary`) record `{from, to}`.
    **Free-text/PII fields (`name`, `email`, `email_domain`, `phone`, `notes`, `role`, `website`)
    record `{changed: true}` — never raw `from`/`to` values.** The
    `core/activity/metadata.ts` denylist checks **key names, not values**, so this discipline is the
    only thing preventing PII leakage; enforce it in the wrappers and assert it in Task 15.

## Non-scope

- Recording activity from mutations (Tasks 07/08 call these wrappers); resolver permission
  enforcement (Tasks 06/07/08).
- Dashboard permission affordance helpers (Task 09).

## Implementation Notes

- Mirror the 0026/0027/0029 catalog + seed pattern, but **without** any event-scope allowlist edit —
  that step does not apply to workspace-scoped keys. The API workspace assignability set derives
  from the catalog; confirm the negative tests prove `partner.*` keys are not event-eligible.
- Add a category constant/string `"partners"` if the catalog groups by a typed category union.

## Likely Files / Modules

- `apps/api/src/core/permissions/permissions.constants.ts`,
  `apps/api/src/core/permissions/roles.constants.ts`.
- `apps/api/src/core/activity/types.ts`, `apps/api/src/modules/partners/activity.ts`.

## Acceptance Criteria

- [ ] 11 `partner.*` keys in the catalog under a new `partners` category.
- [ ] **No** `partner.*` key in `OPERATIONAL_EVENT_PERMISSION_KEYS` or `EVENT_ROLE_PERMISSION_KEYS`.
- [ ] Owner + Admin receive all partner keys (automatically); no other seeded role receives partner
      keys by default.
- [ ] 7 activity types in `activityTypeValues`; no `partner.deleted`/`partner_contact.removed`; actor
      enum unchanged.
- [ ] Activity wrappers exist; bounded fields use `{from,to}`, free-text/PII uses `{changed:true}`.

## Test Expectations

- [ ] Negative catalog test: **no `partner.*` key is event-eligible** (mirror the existing "no
      `workspace.*` in `EVENT_PERMISSIONS`" test).
- [ ] Test (here or Task 15): each wrapper's metadata passes the activity denylist **and** contains
      no raw name/email/notes/phone values.

## Validation

- [ ] `pnpm typecheck`
- [ ] `pnpm test`

## Permission / Security Notes

- These keys are the authorization vocabulary for Tasks 06/07/08. The conservative Owner/Admin-only
  default is deliberate — broadening it is a Task 01 product decision, not an implementation choice.

## Activity Logging Notes

- This task defines the types + wrappers; Tasks 07/08 invoke them inside mutation transactions. The
  no-raw-PII rule is value-level (the denylist only checks keys).

## Handoff Notes

- Tasks 07/08 import the wrappers; Task 06 enforces the read keys (`partner.view`,
  `partner.contacts.view`, `partner.activity.view`); Task 09 dashboard helpers consume the catalog
  constants (no hardcoded strings scattered).
