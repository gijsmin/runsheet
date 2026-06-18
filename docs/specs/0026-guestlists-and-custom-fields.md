# 0026 — Guestlists and Custom Fields

## Status

shipped

Approved by the human reviewer on `2026-05-23T16:23:59Z` and shipped: guestlist +
custom-field CRUD, reorder, permissions, and activity are live. Resolver-level
plan-cap / uniqueness / reorder-negative / archive-restore-idempotency coverage was
extended in WP-22.

## Approval Record

- Reviewer approval: the human reviewer explicitly approved the resolved
  readiness decisions from the Guestlists Spec Finalization Pass.
- Current branch: `main`
- Local commit SHA: `40a710ef63ac103aac3b9151e783770756bb11e1`
- `origin/main` SHA: `40a710ef63ac103aac3b9151e783770756bb11e1`
- Approval date/time: `2026-05-23T16:23:59Z`
- Canonical spec path:
  `docs/specs/0026-guestlists-and-custom-fields.md`
- Final status: `approved`
- Resolved decisions summary: canonical `0026` spec path; guestlist-scoped
  custom-field permissions; `guestlist.*` and `custom_field.*` activity names;
  seeded role behavior as documented; activity visibility through
  `event.activity.view`; attendee counts omitted until Attendees; nullable
  output-only `briefing_template_id` with no FK/write input; exact color
  validation; stable option values and default validation;
  `FEATURE_NOT_AVAILABLE` with HTTP 402 for custom-field management gating;
  plan-limit UI from active list plus billing limit with mutation error
  authoritative; repo-backed `canCreateGuestlist` counting.

## Context

With the event dashboard shell (`0024`) and settings/memberships (`0025`) in place, this spec adds the first real event-domain data model: **guestlists** and their **custom fields**. A guestlist is an event-specific group of attendees that determines how attendees are grouped and which custom fields apply. Custom fields are configured per guestlist. Items (`0027`) and the Create Event v13 flow (`0028`) both depend on this spec landing first; this spec was renumbered (formerly `0027`) so the dependency chain reads in spec order.

No guestlist or custom-field tables, modules, permissions, or activity types exist yet. This spec introduces them across `packages/database` (schema/enums/repositories), `apps/api` (module + SDL + resolvers), and `apps/dashboard` (surfaces mounted under the `0024` event shell). It covers field **definitions** only — attendee custom-field **values** belong to the future Attendees spec (a separate, not-yet-numbered spec; note that `0028` now denotes Event Create v13 after the renumber, so the prior "0028 = Attendees" placeholder is no longer valid), which is out of scope here.

## Goals

- Create, update, and archive/restore guestlists within an event, with name, slug, and `code_prefix` unique within that event.
- Configure custom fields per guestlist across the nine MVP field types, with required and sticky booleans, ordering, and inline options for select/multi-select.
- Mount guestlist + custom-field surfaces under the `0024` event shell.
- Enforce event-scoped permissions and plan gates (`guestlistsPerEvent` limit; `customFields` feature).
- Record activity for guestlist and custom-field lifecycle.

## Non-Goals / Out of Scope

- Attendee data and attendee custom-field **values** (owned by the future Attendees spec — not `0028`, which is Event Create v13 after the renumber), including move-between-guestlists value preservation.
- Briefing template selection UI (the `briefing_template_id` slot is added as a nullable column now; templates and their selection UI are owned by the Templates spec).
- Order portal exposure of guestlists/fields (owned by Orders/Order-portal specs).
- Check-in usage of sticky fields (owned by Check-in spec).
- Hard delete (`guestlist.delete`, `custom_field.delete`) — administrative cleanup only, not an MVP product action.

## Product Docs Consulted

- `docs/product/mvp.md`
- `docs/product/core-flows.md`

## Design Reference

The approved dashboard UI source of truth for this spec is
`docs/designs/event-settings-guestlists/`, including:

- `guestlists.html`
- `guestlists.png`
- `custom-fields.png`
- `edit-custom-field.png`
- `edit-slug.png`
- `archived.png`
- `limit-reached.png`
- `view-only.png`

## Domain Docs Consulted

- `docs/domains/guestlists.md` (guestlist model, slug, `code_prefix`, configuration, permissions, invariants, activity)
- `docs/domains/custom-fields.md` (field types, key/label, options, required/sticky, validation, invariants, activity)
- `docs/domains/events.md` (event boundary; guestlists belong to one event)

## Decisions Applied

- **Custom field options are stored inline as JSON** on the custom-field record — there is **no** separate options table in MVP, per `docs/domains/custom-fields.md` §"Field Option Record" ("A separate `field_options` table is not part of MVP"). (This supersedes the earlier roadmap mention of a `custom_field_options` table.)
- **Field key is frozen after creation; label is editable** per `docs/domains/custom-fields.md` §"Field Key"/"Field Label". Changing the key is not allowed.
- **Field type is immutable once values exist** per `docs/domains/custom-fields.md` §"Custom Field Update" (no attendee values exist yet in this spec, but the rule is enforced from the start: type is set at creation; changing it requires a new field).
- **Per-event uniqueness** for guestlist `name`, `slug`, and `code_prefix` per `docs/domains/guestlists.md` invariants and §"Security Rules".
- **`code_prefix` rules**: exactly 3 chars, letters and digits only, uppercased on save, unique per event, editable; auto-suggested from name (`docs/domains/guestlists.md` §"Guestlist Code Prefix"). Changing it changes rendered attendee display IDs (derived, not stored) — surface a warning (relevant once attendees exist).
- **Guestlist slug** mirrors the event-slug approach from `0024` and `docs/domains/guestlists.md` §"Guestlist Name and Slug": generated from name, unique per event, lowercase, hyphenated; editable with uniqueness validation; not auto-changed on rename.
- **Options have stable identifiers** so renaming a label preserves stored values (`docs/domains/custom-fields.md` §"Field Options").
- **Non-destructive archive/restore**; deletion separate from status (`docs/domains/guestlists.md` §"Guestlist Status Field").
- **Plan gates** reuse the billing entitlement module surface:
  `canCreateGuestlist` (limit `guestlistsPerEvent`) and
  `hasFeature("customFields")` from
  `apps/api/src/modules/billing/entitlements/`. The existing
  `canCreateGuestlist` placeholder must be replaced with event-scoped
  active/non-deleted guestlist counting from the repository before create
  mutations ship.
- **Slug routing vs. canonical id**: all dashboard routes for this feature use `events/$eventSlug/guestlists/...`; all GraphQL queries and mutations use the **canonical event UUID** read from the `0024` `EventRouteContext` (`event.id`), never the slug. The slug is a routing/readability concern only and is never sent to guestlist/custom-field resolvers.
- **Permission naming**: custom-field definition permissions use
  guestlist-scoped keys (`guestlist.custom_fields.view` and
  `guestlist.custom_fields.manage`) for this MVP. Standalone
  `custom_field.*` permissions are not introduced by this spec; they remain a
  future option for custom-field value or cross-guestlist field-management work.
- **Activity permission gating**: guestlist and custom-field definition activity
  is event activity and is visible through the existing `event.activity.view`
  permission. This spec does not add `guestlist.activity.view`.
- **System-role assignments**: Owner and Admin workspace roles receive the new
  guestlist keys through the permission catalog and therefore grant
  workspace-wide all-event guestlist access. The seeded workspace
  `guestlist_manager`, `checkin_staff`, and `viewer` roles remain minimal
  workspace-visibility roles (`workspace.view`) and do not gain workspace-wide
  guestlist access. The seeded Event Manager and Guestlist Manager event roles
  receive all guestlist definition/configuration keys. The seeded Viewer event
  role receives read-only guestlist keys (`guestlist.view` and
  `guestlist.custom_fields.view`). The seeded Check-in Staff event role receives
  no guestlist definition/configuration keys in this spec; check-in-specific
  guestlist visibility is owned by a future Check-in/Attendees spec.
- **Guestlist counts**: attendee count fields are omitted from the GraphQL
  contract until the future Attendees spec owns attendee data. This spec may
  show a custom-field count in the dashboard by counting returned
  `Guestlist.customFields` rows; it must not expose or fake attendee totals.
- **`briefing_template_id` slot**: the database stores
  `briefing_template_id` now as a nullable UUID column with no FK constraint
  because the templates table does not exist yet. The field is returned as
  nullable `briefingTemplateId` for forward compatibility, but create/update
  inputs do not accept it in this spec. Templates will add write validation and
  the same-event `briefing_page` constraint later.
- **Color validation**: `color` is nullable and, when provided, must be a hex
  color (`#RGB` or `#RRGGBB`) normalized by validation to `#RRGGBB`.
- **Stable custom-field option values**: option `value` is generated from the
  option label at option creation time using a lowercase snake_case key, with
  numeric suffixes for collisions. Values must match `^[a-z0-9_]{1,60}$`, be
  unique within the field, and are immutable after attendee values exist.
  Because values do not exist in this spec, update flows may replace option
  sets, but they still must preserve stable values for unchanged options.
  Renaming an option changes only `label`; reordering changes only array order /
  `sortOrder`; removing an option removes it from future selectable options but
  never deletes historical attendee values once values exist. `defaultValue`
  must be type-compatible; for `select` it must match one option value, and for
  `multi_select` every value must match an option.
- **Feature-gate error**: custom-field management mutations denied by the
  `customFields` plan feature throw `FEATURE_NOT_AVAILABLE` with exposed details
  `{ feature: "customFields", resource: "custom_fields" }` and HTTP status 402.
  The feature gate applies to create, update, archive, restore, and reorder
  custom fields. Reads are permission-gated but not feature-gated so existing
  configuration remains visible after a downgrade.
- **Plan-limit UI surface**: no separate create-capability query is introduced.
  The dashboard computes the guestlist create affordance from the active
  guestlist list plus the workspace plan limit/usage data already exposed by
  billing, and still treats the create mutation's `PLAN_LIMIT_EXCEEDED` response
  as authoritative for races or stale data.
- **Final dashboard design direction**: the approved artifacts in
  `docs/designs/event-settings-guestlists/` supersede earlier dashboard UI notes.
  The dashboard uses product-facing terminology, hides backend identifiers by
  default, treats guestlist identity as color-only, moves archive/restore into
  footer or secondary actions, and uses drag-and-drop plus keyboard-accessible
  move actions for ordered guestlists, custom fields, and select options.

## Data Model Changes

New enums (`packages/database/src/enums/`):

- `guestlist_status`: `active`, `archived`.
- `custom_field_type`: `text`, `long_text`, `email`, `phone`, `number`, `date`, `select`, `multi_select`, `checkbox`.
- `custom_field_status`: `active`, `archived`.

New table `guestlists` (`packages/database/src/schema/guestlists.ts`):

- `id` (uuid pk), `workspace_id` (denormalized; matches event's workspace), `event_id` (fk, ownership source), `name`, `slug`, `code_prefix`, `description` (nullable), `color` (nullable), `sort_order` (int), `status` (`guestlist_status`, default `active`), `briefing_template_id` (uuid, **nullable, no FK constraint yet** — target templates table does not exist; output-only in this spec; write validation is owned by the Templates spec), `created_by_user_id`, `updated_by_user_id`, `archived_at` (nullable), `deleted_at` (nullable), `created_at`, `updated_at`.
- Indexes/constraints: unique `(event_id, slug)`, unique `(event_id, code_prefix)`, unique `(event_id, name)` (case-folded per domain "names must be unique within an event"); index `(event_id, status, deleted_at)` for listing.

New table `custom_fields` (`packages/database/src/schema/custom-fields.ts`):

- `id`, `workspace_id`, `event_id` (denormalized for scoping), `guestlist_id` (fk, ownership source), `label`, `key`, `type` (`custom_field_type`), `required` (bool, default false), `sticky` (bool, default false), `sort_order` (int), `description` (nullable), `options` (jsonb, nullable — array of `{ value, label, sortOrder? }` for select/multi_select), `default_value` (jsonb/nullable), `portal_editable` (bool, default false), `status` (`custom_field_status`, default `active`), `created_by_user_id`, `updated_by_user_id`, `archived_at`, `deleted_at`, `created_at`, `updated_at`.
- Constraints: unique `(guestlist_id, key)`; index `(guestlist_id, status)` and `(guestlist_id, sort_order)`.

Repositories (`packages/database/src/repositories/`): `guestlists.repo.ts`, `custom-fields.repo.ts` (factories; data-access only; batch lookups `listByEventIds`, `listByGuestlistIds` for DataLoaders). Re-export schema from `packages/database/src/schema/index.ts`. Migration via `pnpm db:generate`.

`@runsheet/validation`: add `OPERATIONAL_EVENT_PERMISSION_KEYS` entries for the new guestlist permission keys (so they participate in the event-permission union), and Zod schemas for guestlist + custom-field inputs (field-type/options validation).

## API or Handler Changes

New module `apps/api/src/modules/guestlists/` (folder-scoped files; one resolver per file; concern folder for custom fields):

- `module.ts`, `resolvers.ts` (slice composer), `mapper.ts`, `fields.ts`.
- `custom-fields/` concern folder: `mapper.ts`, `fields.ts`, validation helpers.
- Queries: `queries/guestlists.ts` (by event, filter active/archived), `queries/guestlist.ts` (by id), custom fields exposed as a field on `Guestlist` (resolved via DataLoader) — no separate top-level custom-field query needed in MVP.
- Mutations: `mutations/create-guestlist.ts`, `update-guestlist.ts`, `archive-guestlist.ts`, `restore-guestlist.ts`, `reorder-guestlists.ts`; `mutations/create-custom-field.ts`, `update-custom-field.ts`, `archive-custom-field.ts`, `restore-custom-field.ts`, `reorder-custom-fields.ts`.
- All reads/writes via `ctx.repos.*`; multi-row writes (e.g. reorder, create-with-initial-fields) via `ctx.db.transaction(async ({ repos }) => …)`.
- DataLoaders (`apps/api/src/core/graphql/loaders/`): guestlists-by-event, custom-fields-by-guestlist (prevent N+1 when the event shell lists guestlists with field counts).

SDL — new `apps/api/schema/guestlist.schema.graphql`:

- `type Guestlist` (id, event, name, slug, codePrefix, description, color, sortOrder, status, briefingTemplateId, customFields: [CustomField!]!, createdAt, updatedAt). Attendee count fields are intentionally omitted until the future Attendees spec owns attendee data.
- `type CustomField` (id, label, key, type, required, sticky, sortOrder, description, options, defaultValue, portalEditable, status).
- `enum CustomFieldType` (TEXT, LONG_TEXT, EMAIL, PHONE, NUMBER, DATE, SELECT, MULTI_SELECT, CHECKBOX); `enum GuestlistStatus`/`CustomFieldStatus`.
- Inputs: `CreateGuestlistInput`, `UpdateGuestlistInput`, `CreateCustomFieldInput`, `UpdateCustomFieldInput`, reorder inputs. Guestlist create/update inputs do not include `briefingTemplateId` in this spec.
- Add `guestlists`/`guestlist` queries and the mutations to `Query`/`Mutation` in `root.schema.graphql`.

Run `pnpm codegen` after SDL changes.

Authorization sequence (every resolver): `requireAuth` → resolve the event/guestlist → `requireEventPermission(ctx, { workspaceId, eventId, requiredKey })` → ownership-chain check (custom field → guestlist → event → workspace) → mutate → `recordActivity` in the same transaction. Plan checks: `canCreateGuestlist` before creating a guestlist; `hasFeature("customFields")` before creating/managing custom fields.

## Permissions

New event-scoped keys (added to `apps/api/src/core/permissions/permissions.constants.ts` catalog and `OPERATIONAL_EVENT_PERMISSION_KEYS` in `@runsheet/validation`; assigned to the appropriate system event roles such as Event Manager and Guestlist Manager in `roles.constants.ts`):

- `guestlist.view`
- `guestlist.create`
- `guestlist.update`
- `guestlist.archive`
- `guestlist.restore`
- `guestlist.reorder`
- `guestlist.custom_fields.view`
- `guestlist.custom_fields.manage`

`guestlist.delete` (hard delete) is **not** added as an MVP product permission (administrative cleanup only), per `docs/domains/guestlists.md`. All keys are event-scoped (evaluated via the workspace-role ∪ event-membership union).

Activity visibility uses the existing `event.activity.view` permission. Owner
and Admin workspace roles receive the new guestlist keys through the catalog.
The seeded Event Manager event role receives all eight guestlist keys. The
seeded Guestlist Manager event role receives `event.view`, `event.activity.view`,
and all eight guestlist keys. The seeded Viewer event role receives `event.view`,
`event.activity.view`, `guestlist.view`, and `guestlist.custom_fields.view`. The
seeded Check-in Staff event role receives no guestlist definition/configuration
keys in this spec.

## Activity Log

New canonical activity types (added to `apps/api/src/core/activity/types.ts`):

- `guestlist.created`, `guestlist.updated`, `guestlist.archived`, `guestlist.restored`, `guestlist.reordered`
- `custom_field.created`, `custom_field.updated`, `custom_field.archived`, `custom_field.restored`, `custom_field.reordered`

Recorded via `core/activity/record.ts` inside the mutation transaction. Metadata may include before/after for `name`, `slug`, `code_prefix` (guestlist) and `label`, `required`, `sticky`, `options` (custom field) — never secrets/tokens/storage keys. (`attendee moved between guestlists` activity is owned by the future Attendees spec — not `0028`, which is Event Create v13.)

## File Handling, If Relevant

- None. Guestlists/custom fields hold no files. (`briefing_template_id` is a nullable id slot, not a file.)

## Token/Code Handling, If Relevant

- None. (`code_prefix` and `slug` are public identifiers, not secrets.)

## Validation Rules

- Guestlist: `name` required, unique per event; `slug` generated/edited, unique per event, normalized (lowercase/hyphenated, ≤60); `code_prefix` exactly 3 chars, `[A-Z0-9]{3}`, uppercased, unique per event; `sort_order` stable.
- Guestlist presentation field: `color` nullable; non-null values must be valid hex colors (`#RGB` or `#RRGGBB`) normalized to `#RRGGBB`. Guestlist identity is color-only in this spec.
- Custom field: `label` required; `type` one of the nine; `key` generated from label, unique per guestlist, frozen after creation; `required`/`sticky` booleans (independent — neither implies the other); `select`/`multi_select` must have `options` with stable `value`s; `checkbox` required means an explicit boolean must be set (not necessarily true) per `docs/domains/custom-fields.md` §"Checkbox"; type immutable after creation. Nullable update fields use `null` to clear; omitted update fields leave the stored value unchanged.
- Options: stable `value` identifiers generated from labels as lowercase snake_case with numeric suffixes for collisions; values must match `^[a-z0-9_]{1,60}$` and be unique per field. Renaming an option label preserves the value. Reordering changes only array order / `sortOrder`. Removing an option removes it from future choices but does not erase historical values once attendee values exist.
- Defaults: `defaultValue` must be compatible with the field type. `select` defaults must match one option value; `multi_select` defaults must be an array whose entries all match current option values; `checkbox` defaults must be boolean; text-like/date/email/phone/number defaults must validate through the same per-type input validator that attendee values will use later.
- All uniqueness enforced server-side at the DB constraint + resolver level; never rely on client validation.
- The dashboard must convert backend/internal errors into product-facing copy:
  "Name is required.", "A guestlist with this name already exists.", "Display
  prefix is required.", "Display prefix can use letters and numbers only.",
  "This display prefix is already in use.", "URL slug is already in use.",
  "Field name is required.", "A field with this name already exists.", "Select
  fields need at least one option.", "Option names must be unique.", and
  "Default value must match the field type." Do not expose duplicate keys, raw
  DB constraint names, enum names, GraphQL implementation names, or raw IDs.

## State Transitions

- Guestlist: `active → archived` (archive), `archived → active` (restore). Deletion via `deleted_at` is non-destructive and not an MVP product action.
- Custom field: `active → archived` (archive), `archived → active` (restore). Type/key frozen; only label/required/sticky/options/sort_order/portal_editable/description mutate on update.
- Archive/restore mutations are idempotent: archiving an already archived row or restoring an already active row returns the current row and does not record duplicate activity.
- Reorder mutations operate on active, non-deleted sibling rows only. Inputs must include each active sibling exactly once, reject duplicate/unknown/foreign/archived ids with `INVALID_INPUT`, and no-op successfully without activity when the submitted order is unchanged.
- Mutations under an archived event are rejected by the existing archived-event shell/API rule and remain read-only.

## UI Notes

- Mounted under the `0024` shell at `events/$eventSlug/guestlists/...`, using the canonical event UUID from route context. The approved artifacts in `docs/designs/event-settings-guestlists/` are the UI source of truth.
- The page uses the final two-panel layout: left guestlist list panel, right selected guestlist panel, Details and Custom fields tabs, and a right-side drawer for add/edit custom fields. The normal screen is product-facing and less technical.
- Dashboard terminology:
  - `code_prefix` remains the API/database concept; the UI label is **Display prefix**.
  - `sticky` remains the API/database concept; the UI label is **Pinned**.
  - Custom-field forms use **Field name** and **Field type**.
  - Avoid visible terms: key, stable identifier, portal editable, `custom_field`, `guestlist_id`, raw IDs, and GraphQL/DB names.
- Backend/internal fields may exist, but the dashboard hides technical identifiers by default:
  - Do not show custom field `key` in list rows.
  - Do not show custom field `key` in add/edit forms.
  - Do not show option stable `value` identifiers in the options editor.
  - If generated key allocation collides, surface a product-facing duplicate field-name error.
- Guestlist slug remains supported and editable, but it is not a primary details field. The normal details view may show a subtle "URL slug" row/link only. Slug editing belongs in the advanced/edit slug flow shown in `edit-slug.png`, with duplicate/invalid slug validation and a regenerate-from-name action.
- `portalEditable` support may remain in API/database, but this MVP dashboard screen must not expose portal-editable controls or rows.
- **Guestlist list**: rows show drag handle, color stripe/dot, name, Display prefix badge, custom-field count, Active/Archived badge, and overflow menu. Rows do not show slug as a primary row detail or raw IDs. Search, Active/Archived/All filter, selected state, dnd-kit sorting, and Move up / Move down fallback actions are required.
- **Guestlist details tab**: main editable fields are Name, Display prefix, Description, and Color. Display prefix helper text is "Used to generate attendee display IDs for this guestlist." Show the warning "Changing the display prefix changes rendered attendee display IDs. Existing attendee records are not changed." only after the value has changed. Footer actions: Archive/Restore on the left, Cancel and Save changes on the right, with clean/dirty helper text ("No unsaved changes." / "You have unsaved changes.").
- **Custom fields tab**: rows show drag handle, field name, required asterisk, field type badge, chips for Required, Pinned, Default, N options, Archived badge when applicable, and overflow menu. Rows do not show field key, raw IDs, option stable values, or portal-editable. Add/edit/archive/restore, archived toggle, dnd-kit sorting, and Move up / Move down fallback actions are required.
- **Add/edit custom field drawer**: add title "Add field"; edit title "Edit field - {field name}". Fields: Field name, Field type (disabled on edit), Description, Required switch, Pin this field switch, Default value, and an options editor for select/multi-select. The drawer footer exposes Archive field / Restore field as a secondary action and Cancel / Save field on the right.
- **Options editor**: select and multi-select options show label inputs only. They support add/remove/reorder with dnd-kit and Move up / Move down fallback actions. Validate duplicate labels and missing options with product-facing copy.
- **State coverage**: fully editable, view-only, archived guestlist selected, guestlist limit reached, custom-fields feature unavailable, empty guestlists, empty custom fields, no search results, validation errors, and mutation errors.
- Reordering is disabled when the user lacks permission, the event is archived, the selected guestlist is archived, or the custom-fields feature is unavailable (for field/option ordering).
- Permission-aware affordances; archived event and view-only access are read-only. Archived guestlist selected state follows `archived.png`/the design HTML: compact banner, disabled editing until restored, footer left action becomes Restore guestlist.
- Components under `apps/dashboard/src/modules/guestlists/`; hooks under `…/guestlists/api/`; documents under `apps/dashboard/src/graphql/`. Guestlists is surfaced as Settings → Guestlists in the event sidebar and is gated by `guestlist.view`; the old top-level `$eventSlug/guestlists` route redirects to the Settings sub-page.

## Test Plan

- Backend unit (`*.test.ts`): slug/key generators; `code_prefix` normalization/validation; field-type + options validation (select requires options; checkbox required semantics); reorder ordering helper.
- Backend integration (`*.integration.test.ts`):
  - Guestlist create/update/archive/restore with per-event uniqueness on name/slug/code_prefix (collisions rejected); workspace isolation (same name/slug allowed in different events; never cross-workspace).
  - Custom field create/update/archive/restore; key frozen on update; type immutable; unique key per guestlist; option value stability, duplicate handling, remove/rename/reorder behavior, and `defaultValue` validation.
  - Archive/restore idempotency; reorder exact-set validation; archived-event and archived-row mutation rejection; deleted-row exclusion.
  - Permission enforcement: each mutation rejected without the required event-scoped key; ownership chain (field→guestlist→event→workspace) verified; plan limit (`canCreateGuestlist`) and feature (`customFields`) enforced with exact error codes (`PLAN_LIMIT_EXCEEDED`, `FEATURE_NOT_AVAILABLE`).
  - Activity rows recorded with correct types/metadata (no secrets), including no duplicate activity for idempotent no-ops.
- Dashboard logic-only (`*.test.ts`): pure helpers (e.g. code-prefix suggestion from name, options-editor reducer). No JSX/render tests.
- Manual: compare against `guestlists.png`, `custom-fields.png`,
  `edit-custom-field.png`, `edit-slug.png`, `archived.png`,
  `limit-reached.png`, and `view-only.png`; create guestlists (limit +
  upgrade prompt at cap); edit slug and Display prefix (warning only when
  changed); configure each field type; Required/Pinned toggles; options stable
  on rename while option values remain hidden; archive/restore; permission,
  feature-gate downgrade, archived-guestlist, and archived-event read-only
  behavior.

## Open Decisions

None. The readiness decisions have been approved and implementation tasks may
begin according to the task dependency order.

## Rollout/Migration Notes

- New tables + enums via `pnpm db:generate`; additive, no backfill (no existing rows).
- New permission keys: extend the catalog and `OPERATIONAL_EVENT_PERMISSION_KEYS`, and assign to seeded event roles per this spec; verify `permissionCatalog`/roles seed data and the roles UI reflect them.
- New activity types: extend the union; verify activity metadata denylist still passes (`core/activity/metadata.ts`).
- Run `pnpm codegen` (SDL), `pnpm typecheck`, `pnpm test` + `pnpm test:integration` (DB-backed), and `pnpm verify` before shipping.
- Depends on `0024` (event shell + route context). Independent of `0025` beyond the shared shell. `0027` (Items) is independent. `0028` (Create Event v13) depends on this spec for the guestlist data model and create-time mutations.
