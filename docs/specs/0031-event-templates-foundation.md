# 0031 — Event Templates Foundation

## Status

accepted — implemented on `feature/template-editor-foundation`

Scope frozen 2026-06-22 (`docs/tasks/template-editor-implementation-plan.md`), superseding
the earlier 2026-06-17 deferral. Event templates are **built**: the data model, per-event
CRUD + archive/restore, the `template_media` file kind, the guestlist briefing-template
write path, the `event.templates.manage` permission, activity, and a **dashboard-local
Tiptap authoring editor** all ship. The editor authors content **structure and references
only** — static + dynamic-placeholder blocks, variable tokens, conditional-content
visibility rules, and a simple style config previewed live on the canvas. Runtime
**rendering** and variable/condition **resolution** remain out of scope (future specs).
Reads gate on `event.view` (no dedicated `event.templates.view`); the `reusableTemplates`
plan flag stays reserved.

## Context

Event templates drive briefing pages, order portals, and order emails. They store
Tiptap JSON content and are referenced by guestlists (briefing template) and
orders (portal/email templates) (`docs/domains/templates.md`;
`docs/product/mvp.md` §"Event Templates"). No `templates` table exists in
`packages/database/src/schema/` (confirmed absent) and no template SDL/module
exists. `0026` shipped a forward-reference slot —
`guestlists.briefing_template_id` is a nullable `uuid` with **no FK and no write
input** (`packages/database/src/schema/guestlists.ts:41`: "Templates are owned by
a future spec; this slot is output-only and has no FK yet"), already exposed as
`briefingTemplateId: ID` in `apps/api/schema/guestlist.schema.graphql`.

This spec introduces the template **data model, per-event CRUD, and a dashboard-local
authoring editor**, and closes the dangling guestlist FK. Authoring — content structure,
variable tokens, conditional-content visibility rules, and style — is **in scope**; all
runtime **rendering** and value **resolution** are not. Orders (`0032`) consume
`order_page`/`order_email` templates by id; a future attendee-email spec consumes
`attendee_email`; the future Briefing Pages spec renders `briefing_page` templates. This
spec can ship in parallel with Attendees (`0029`) and Partners (`0030`).

## Goals

- New `templates` table scoped to an event, with `type`
  (`briefing_page`/`order_page`/`attendee_email`/`order_email`), `name`, `description`, Tiptap
  JSON `content`, flexible `style_configuration`, `status`, and soft-delete.
- Per-event template CRUD plus archive/restore, with type-compatibility and
  type-immutability rules.
- Add the `template_media` value to the existing `files_kind` enum and define how
  template media is referenced by `file_id` inside Tiptap JSON (reusing the
  existing files infra; no new upload pipeline).
- Add the FK + same-event/`briefing_page`/active validation to the existing
  `guestlists.briefing_template_id` column, and accept it as a write input on
  guestlist create/update.
- Introduce the `event.templates.manage` permission; record template activity.
- A templates list + a dashboard-local Tiptap authoring editor (static and
  dynamic-placeholder blocks, variable and conditional-content authoring, and a simple
  style config previewed live on the canvas) under the `0024` event shell.

## Non-Goals / Out of Scope

- **All runtime rendering** — briefing-page rendering (future Briefing Pages
  spec), order-portal rendering (`0033`), and order-email rendering (`0032` send,
  via the email package). This spec stores content; it renders nothing.
- **Variable resolution / merge-field engine** and **condition evaluation.** Authoring
  of variable tokens and conditional-content visibility rules **is in scope** (stored as
  references/definitions); only their runtime *resolution/evaluation* is excluded (future
  rendering specs).
- **Render preview.** The design's render preview ("see how it will finally look") is
  **removed** from the product — not merely deferred: the editor is edit-only and renders
  nothing. (A device/viewport width simulator — desktop/tablet/mobile — is a separate
  authoring aid that does ship; it is not a content render.) `template.previewed` activity
  is not introduced.
- **Raw JSON / arbitrary-HTML editing surfaces** and Tiptap extensions beyond the curated
  set — content is authored only through typed blocks; no raw-content escape hatch.
- **Template duplication / versioning / cross-event cloning / a fixed
  style-config schema** — future (`docs/domains/templates.md` §"Future").
- **Order portal/email template selection wiring on orders** — `0032` (orders
  don't exist yet).
- **Hard delete** — administrative cleanup only.

## Product Docs Consulted

- `docs/product/mvp.md` (§"Event Templates", §"Files and Uploads")
- `docs/product/vision.md` (§"Event", §"Event-level presentation control")

## Domain Docs Consulted

- `docs/domains/templates.md` (template record, types, Tiptap content, style
  config, type-immutability/compatibility, media, status)
- `docs/domains/files.md` (`template_media` kind, event-scoped ownership, `file_id`
  references, derived URLs, access via `event.templates.manage`)
- `docs/domains/guestlists.md` / `docs/domains/briefing-pages.md`
  (`briefing_template_id` selection: same-event, `briefing_page`, active)
- `docs/domains/activity.md` (template activity strings)
- `docs/ai/CONVENTIONS.md` (Template Conventions: Tiptap source of truth, `file_id`
  media; File Conventions; soft-delete; permission naming)

## Design References

Design source: `docs/designs/templates/`. The editor screenshots inform the
dashboard surface; per-screenshot scope is in the matrix below.

- `docs/designs/templates/editor.png`
- `docs/designs/templates/editor.properties.png`
- `docs/designs/templates/editor.selected-block.png`
- `docs/designs/templates/editor.scoped-blocks.png`
- `docs/designs/templates/editor.variable-picker.png`
- `docs/designs/templates/editor.mobile.png`
- `docs/designs/templates/editor.insert-block.mobile.png`
- `docs/designs/templates/editor.properties.mobile.png`
- `docs/designs/templates/editor.selected-block.mobile.png`
- `docs/designs/templates/editor.locked-template.png`
- `docs/designs/templates/conditional-dialog.png`
- `docs/designs/templates/conditional-dialog.empty-incomplete.png`
- `docs/designs/templates/conditional-dialog.mobile.png`
- `docs/designs/templates/components.png`

Design scope matrix:

| Screenshot | Scope |
|---|---|
| `docs/designs/templates/editor.png` | in scope |
| `docs/designs/templates/editor.scoped-blocks.png` | in scope |
| `docs/designs/templates/editor.variable-picker.png` | in scope |
| `docs/designs/templates/editor.selected-block.png` | in scope |
| `docs/designs/templates/editor.mobile.png` | in scope |
| `docs/designs/templates/editor.insert-block.mobile.png` | in scope |
| `docs/designs/templates/editor.selected-block.mobile.png` | in scope |
| `docs/designs/templates/editor.properties.png` | partial (simplified styling) |
| `docs/designs/templates/editor.properties.mobile.png` | partial (simplified styling) |
| `docs/designs/templates/editor.locked-template.png` | replaced (referenced indicator, no lock) |
| `docs/designs/templates/conditional-dialog.png` | in scope (visibility-rule builder) |
| `docs/designs/templates/conditional-dialog.empty-incomplete.png` | in scope (empty / incomplete-rule states) |
| `docs/designs/templates/conditional-dialog.mobile.png` | in scope (mobile sheet) |
| `docs/designs/templates/editor.preview-mode.png` | removed (render preview dropped from product) |
| `docs/designs/templates/editor.preview.mobile.png` | removed (render preview dropped from product) |
| `docs/designs/templates/components.png` | reference only |

## Decisions Applied

- **Authoring, not rendering.** This spec ships the template data model, per-event CRUD,
  the `template_media` files-kind value, the guestlist FK + selection validation, and a
  dashboard-local authoring editor. It stores content **structure and references** only —
  it does **not** render anything or resolve variables/conditions.
- **Template record fields** follow `docs/domains/templates.md` §"Template Record"
  verbatim: `id`, `workspace_id`, `event_id`, `type`, `name`, `description`,
  `content`, `style_configuration`, `status`, `created_at`, `updated_at`,
  `deleted_at`. `event_id` is the ownership source; `workspace_id` is denormalized.
- **Type enum** is `briefing_page`, `order_page`, `attendee_email`, `order_email`
  (`docs/tasks/template-editor-implementation-plan.md` §3). All four are creatable/editable
  in v1; only `briefing_page` has a live consumer (guestlist selection). `order_page`,
  `attendee_email`, and `order_email` are authorable but not selected by any runtime flow
  until their consuming specs ship.
- **Content is a strict, typed `TemplateDocument` (not raw Tiptap JSON);
  `style_configuration` is a typed simple config.** The editor uses Tiptap as an
  implementation detail but persists a Zod-validated `TemplateDocument`, never raw Tiptap
  JSON; every save is validated (`@runsheet/validation`). Content is the source of truth;
  rendered HTML is output-only and never round-tripped back into stored content
  (`docs/ai/CONVENTIONS.md` §"Template Conventions"). `style_configuration` is a small
  typed schema (page/content surfaces, accent/text/muted/border colors, content width,
  card radius, padding density) previewed live on the editor canvas via `--tpl-*` CSS
  vars; the editor exposes page background + the accent/text/muted/border colors (width,
  radius, padding are fixed defaults). This editor preview is **not** runtime rendering.
- **Type is immutable once referenced.** A template's `type` may be edited only
  while it is **not referenced** by any guestlist (`briefing_template_id`) or order
  (`portal_template_id`/`email_template_id`) (`docs/domains/templates.md`
  §"Template Type Immutability"). In this spec only guestlist references exist;
  `0032` extends the reference check to orders. Type-compatibility is enforced at
  every selector (a `briefing_page` template cannot be selected as a portal/email
  template and vice versa).
- **Media via the existing files infra.** Template media uses file kind
  `template_media` (event-scoped: `workspace_id`/`event_id` match the template's
  event, `user_id` null), referenced **only** by `file_id` inside Tiptap JSON
  nodes — never a permanent URL (`docs/domains/files.md` §"Template Media";
  `docs/ai/CONVENTIONS.md`). This reuses the existing
  `createFileUpload`/`completeFileUpload` flow (`apps/api/src/modules/files/`); no
  new upload pipeline. There is **no** `*_file_id` FK column for template media —
  the linkage lives inside the content JSON. URL resolution at read time is
  deferred to the rendering specs.
- **Closes the `guestlists.briefing_template_id` FK.** This spec adds the FK
  constraint to the existing column and accepts `briefingTemplateId` as a write
  input on guestlist create/update, validating it references a **same-event,
  `briefing_page`, active** template (`docs/domains/templates.md`;
  `docs/domains/briefing-pages.md` §"Briefing Template Selection"). The column +
  output field already exist from `0026`.
- **Permission key is `event.templates.manage`** (the only template permission the
  docs name — `docs/domains/files.md` §"Access Rules", `docs/domains/orders.md`).
  Template reads are gated on the existing `event.view`. A dedicated
  `event.templates.view` is **not** introduced to avoid inventing a key the docs
  don't define. (See Open Questions.)

## Data Model Changes

New enum (`packages/database/src/enums/templates.ts`, re-exported from
`enums/index.ts`; `pgEnum` pattern per `enums/guestlists.ts`):

- `template_type`: `briefing_page`, `order_page`, `attendee_email`, `order_email`.
- `template_status`: `active`, `archived`.

Extend the existing `files_kind` enum (`packages/database/src/enums/files.ts`) to
add the value `template_media` (reserved future value documented in
`docs/domains/files.md`; currently only `workspace_logo`, `event_image`,
`user_avatar` are implemented). This is an additive enum value (a DB migration)
and must update all file-kind touchpoints: the DB enum, `files_kind_scope_check`,
GraphQL `FileKind`, file validation, mapper projection, storage-key/URL hiding,
and the permission branch that allows event-scoped `template_media` uploads only
with `event.templates.manage`.

New table `templates` (`packages/database/src/schema/templates.ts`):

- `id` (uuid pk), `workspace_id` (denormalized; matches event workspace),
  `event_id` (fk → events, ownership source, `onDelete: cascade`), `type`
  (`template_type`), `name` (text), `description` (text, nullable), `content`
  (jsonb — Tiptap JSON), `style_configuration` (jsonb, nullable), `status`
  (`template_status`, default `active`), `created_by_user_id` /
  `updated_by_user_id` (fk → users, `onDelete: set null`), `archived_at`
  (nullable), `deleted_at` (nullable), `created_at`, `updated_at`.
- Constraints/indexes: unique `(event_id, type, lower(name))` (case-folded name
  uniqueness per type within an event); index `(event_id, type, status,
  deleted_at)` for listing/selectors.

Modify `guestlists` (`packages/database/src/schema/guestlists.ts`):

- Add the FK constraint on the existing `briefing_template_id` column
  → `references((): AnyPgColumn => templates.id, { onDelete: "restrict" })`
  (`onDelete: restrict` — a template referenced by a guestlist cannot be hard-deleted;
  removal is blocked by a resolver preflight, while archive is allowed because archiving
  keeps existing references valid). No new column — the nullable `briefing_template_id`
  already exists from `0026`. The FK enforces existence only; same-event, `briefing_page`
  type, active status, and non-deleted checks remain resolver/repository validation
  because a plain FK cannot express those product constraints.

Repositories (`packages/database/src/repositories/`, factory + data-access only,
batch `listByEventIds` for DataLoaders, per `guestlists.repo.ts`):
`templates.repo.ts` (incl. `findReferencingGuestlists(templateId)` for the
type-immutability and delete-safety preflight). Re-export schema from
`packages/database/src/schema/index.ts`. Migration via `pnpm db:generate`.

`@runsheet/validation`: add `event.templates.manage` to
`OPERATIONAL_EVENT_PERMISSION_KEYS`; add Zod schemas (`createTemplateInputSchema`,
`updateTemplateInputSchema`) validating `type`, `name`, a strict `TemplateDocument`
`content` (typed blocks/marks, safe hrefs, type-scoped blocks, conditional definitions),
and a typed `style_configuration`. Extend the guestlist input schemas to accept and
validate `briefingTemplateId`.

## API or Handler Changes

New module `apps/api/src/modules/templates/` following the `guestlists/`/`items/`
layout (`module.ts`, `resolvers.ts` slice composer, `mapper.ts`, `fields.ts`,
`activity.ts`, `helpers/`):

- Mutations (one per file): `mutations/create-template.ts`, `update-template.ts`,
  `archive-template.ts`, `restore-template.ts`. Template media uses the existing
  `createFileUpload`/`completeFileUpload` mutations (`apps/api/src/modules/files/`)
  with `kind: template_media` + the template's event scope; the `file_id` is then
  embedded by the client into the Tiptap content on `updateTemplate` — no new
  upload mutation is added.
- Queries: templates exposed as a field on `Event`
  (`event.templates(filter: TemplatesFilter): [Template!]!`, bounded → plain
  array, like `event.items`) resolved via DataLoader, plus `template(id): Template`.
- Guestlist create/update resolvers (`apps/api/src/modules/guestlists/`) are
  extended to accept `briefingTemplateId` and validate it (same-event,
  `briefing_page`, active) — the write path `0026` deferred to "the Templates
  spec".
- Multi-step writes wrap in `ctx.db.transaction(async ({ repos }) => …)`.

SDL — new `apps/api/schema/template.schema.graphql`:

- `type Template` (id, event, type, name, description, content, styleConfiguration,
  status, createdAt, updatedAt). `content`/`styleConfiguration` use the existing
  `JSON` scalar (`apps/api/schema/scalars.schema.graphql`). `archived_at`/
  `deleted_at` are not exposed; `status` is.
- `enum TemplateType` (BRIEFING_PAGE, ORDER_PAGE, ATTENDEE_EMAIL, ORDER_EMAIL);
  `enum TemplateStatus` (ACTIVE, ARCHIVED). `input TemplatesFilter`
  (`type: TemplateType`, `status: TemplateStatus`, `includeArchived: Boolean =
  false`); `Create/Update` inputs.
- Add `template` to `Query`, `event.templates` to `Event`, and the mutations to
  `Mutation`. Add `briefingTemplateId: ID` to `CreateGuestlistInput`/
  `UpdateGuestlistInput` (the field already exists as output on `Guestlist`).
  Mutations **return the entity directly**. Run `pnpm codegen`.

Authorization sequence (mirroring `create-guestlist.ts`): `requireAuth` → resolve
event/template → ownership chain (template → event → workspace) →
`requireEventPermission(ctx, { workspaceId, eventId, requiredKey:
"event.templates.manage" })` for writes (reads require `event.view`) →
`assertEventEditable` → `parseInput` → mutate + `recordActivity` in the same
transaction. Template-media `file_id` references in `content` are validated
(kind = `template_media`, same event/workspace, `user_id` null) on
create/update.

## Permissions

New event-scoped key (added to
`apps/api/src/core/permissions/permissions.constants.ts` under the `events`
category, and to `OPERATIONAL_EVENT_PERMISSION_KEYS` in `@runsheet/validation`):

- `event.templates.manage` — create/update/archive/restore templates, and the
  permission template-media uploads ride on (`docs/domains/files.md` §"Access
  Rules": "Template media: `event.templates.manage` on the template's event").

Template **reads** (`event.templates`, `template`) require the existing
`event.view`. No `event.templates.view` is introduced (the docs do not define it).

Seeded role assignment (in `roles.constants.ts`):

- Workspace Owner / Admin: `event.templates.manage` through the catalog.
- Event Manager: `event.templates.manage`.
- Event Guestlist Manager / Viewer / Check-in Staff: no `event.templates.manage`;
  they retain `event.view` (so they can read templates and select a briefing
  template where they manage guestlists) — confirm Guestlist Manager's
  template-selection need in review.

Template activity is event activity, visible through the existing
`event.activity.view`.

## Activity Log

New canonical activity types (added to `apps/api/src/core/activity/types.ts`;
strings from `docs/domains/activity.md` §"Template Activity", reserved "for a
future template spec" — **0031 activates them**):

- `template.created`, `template.updated`, `template.archived`,
  `template.restored`
- `template.media_added`, `template.media_removed` (recorded when the Tiptap
  `content` diff on `updateTemplate` adds/removes a `template_media` `file_id`
  reference)

`template.deleted` (soft/hard) and `template.duplicated` remain **future** (deletion is
administrative; template-level duplication is deferred). `template.previewed` is **not
introduced** — render preview is removed from the product.

Recorded via `core/activity/record.ts` inside the mutation transaction, with
domain wrappers in `apps/api/src/modules/templates/activity.ts`. Target type
`template` (target id = template id). Metadata uses `{ field: { from, to } }` for
bounded fields (`type`, `status`); free-text `name`/`description` and `content`
JSON are recorded as `{ field: { changed: true } }`, never raw. `media_added`/
`media_removed` record `{ added: [file_ids], removed: [file_ids] }` — **`file_id`s
only, never file URLs or storage keys** (the `core/activity/metadata.ts` denylist
rejects `/url$/i`, `/storage_key/i`, etc.).

## File Handling, If Relevant

- File kind `template_media` (added to `files_kind`): **event-scoped**
  (`workspace_id`/`event_id` match the template's event, `user_id` null), uploaded
  via the existing presigned-PUT flow
  (`createFileUpload`/`completeFileUpload`, `apps/api/src/modules/files/`).
- Media is referenced **only** by `file_id` embedded in Tiptap content JSON nodes.
  There is **no** `*_file_id` FK column for template media. `storage_key` is never
  returned to clients; URL resolution at read time is **deferred** to the rendering
  specs (this spec stores and validates `file_id` references only).
- On create/update, every `template_media` `file_id` referenced in `content` must
  resolve to a file with `kind = template_media`, the same `workspace_id` +
  `event_id` as the template, and `user_id` null; cross-event/cross-workspace
  references are rejected (`docs/domains/files.md` §"Security Rules").

## Token/Code Handling, If Relevant

- None.

## Validation Rules

- `name`: required, trimmed, 1–120 chars, case-folded unique per `(event_id,
  type)`.
- `type`: one of the three enum values; required on create.
- `content`: required, a strict typed `TemplateDocument` (Zod-validated: typed
  block/mark union, safe hrefs, type-scoped blocks, conditional-content definitions; no
  raw-JSON escape hatch). Variable/condition *resolution* is out of scope. Embedded
  `template_media` `file_id` references validated as above.
- `style_configuration`: optional; a typed simple style config (Zod-validated; unknown
  keys rejected), defaulted when absent.
- `description`: optional, trimmed, ≤ 500 chars, nullable.
- `briefingTemplateId` (on guestlist create/update): optional/nullable; when set,
  must reference a **same-event, `type = briefing_page`, active, non-deleted**
  template; otherwise `INVALID_INPUT`. Explicit null clears the selection.
- `UpdateTemplateInput` is patch-style: omitted fields unchanged; nullable fields
  cleared with explicit null. **`type` may be changed only if the template is not
  referenced** by any guestlist (and, once `0032` ships, any order); otherwise
  `INVALID_INPUT`.
- All uniqueness/ownership/type-compatibility enforced server-side at the DB
  constraint + resolver level.

## State Transitions

- Template: `active → archived` (`archiveTemplate`), `archived → active`
  (`restoreTemplate`). Archive/restore are idempotent. Soft-delete via `deleted_at`
  is administrative, not a product action; a guestlist-referenced template cannot be
  hard-deleted (FK `onDelete: restrict` + resolver preflight), while archive is allowed
  and keeps existing references valid.
- Type: editable while unreferenced; frozen once a guestlist (or, from `0032`, an
  order) references the template.
- Mutations under an archived event are rejected by `assertEventEditable`.

## UI Notes

- Replace the placeholder at
  `apps/dashboard/src/routes/_app/$workspaceSlug/events/$eventSlug/templates/index.tsx`
  with an event-scoped surface under the `0024` shell, using the canonical event
  UUID from route context.
- Templates are low-volume and edited in place, so use the **inline master-detail
  editor** pattern from guestlists/items
  (`apps/dashboard/src/modules/items/components/item-list-page.tsx` +
  `WorkspaceDetailLayout`) inside the existing event Resources/top-level route
  family. Use a detail-mode union `create | edit | empty | not-found`; route file
  shape is
  `apps/dashboard/src/routes/_app/$workspaceSlug/events/$eventSlug/templates/{-$templateId}/{-$tab}.tsx`
  with a reserved `/new` id. Do not move templates under `settings/templates` or
  use `SettingsWorkspaceTopbar`.
- List rows show template type (briefing page / order portal / order email), name,
  and status; filter active/archived. Loading / empty / filtered-empty / error via
  the guestlist manual pattern (`guestlist-list-panel.tsx`).
- Detail editor: name + type (disabled when referenced) + status + a **dashboard-local
  Tiptap authoring editor** (`apps/dashboard/src/modules/templates/editor/`). The editor
  core is config-driven (no GraphQL/route/mutation deps) and persists a Zod-validated
  `TemplateDocument`, never raw Tiptap JSON. Toolbar: paragraph, heading, bold, italic,
  underline, bulleted/numbered list, link (safe-URL gated), undo/redo, an insert menu
  (type-scoped static + dynamic-placeholder blocks), a variable picker, and a
  device/viewport width toggle. Selected blocks expose contextual config (desktop floating
  toolbar / mobile context bar) plus a config surface; conditional-content blocks open a
  visibility-rule builder. Dynamic blocks render placeholders and never fetch/resolve.
  Media insertion uses the existing upload hook
  (`apps/dashboard/src/modules/files/api/use-file-upload.ts`) and embeds the returned
  `file_id`; signed URLs resolve only for the authoring-canvas preview. A properties panel
  exposes the template type + the editable style colors, previewed live on the canvas via
  `--tpl-*` vars. Keyboard access, visible focus, media upload loading/error states, and
  the dirty-tracking + unsaved-changes discard dialog (TanStack `useBlocker`) all apply.
- The guestlist detail editor (`0026` surface) gains a **briefing template
  selector** — a select of the event's active `briefing_page` templates writing
  `briefingTemplateId`. This is the write path `0026` deferred.
- Permission-aware affordances: reads need `event.view`; create/edit/archive/
  restore need `event.templates.manage`; access-limited state (not empty) when
  lacking view; archived event ⇒ read-only. Mutations via module `api/` hooks
  (`apps/dashboard/src/modules/templates/api/`) with documents under
  `apps/dashboard/src/graphql/`. i18n keys only; design-system tokens only.
- Mobile/accessibility: `WorkspaceDetailLayout` uses the event shell's responsive
  list/detail swap; toolbar buttons are icon buttons with labels/tooltips;
  archive/restore confirmations trap focus and return it to the opener; tab links
  expose current state; raw content controls must not overlap on narrow viewports.

## Test Plan

- Shared/backend unit (`*.test.ts`): strict `TemplateDocument` validator (typed blocks,
  safe-href rejection of dangerous schemes, type-scoped blocks, conditional definitions);
  `template_media` `file_id` extraction/diff helper; style-config parse/merge;
  type-immutability predicate; name normalization.
- Backend integration (`*.integration.test.ts`):
  - Template create/update/archive/restore per type with `(event_id, type, name)`
    uniqueness (collisions rejected); workspace/event isolation.
  - Type-compatibility: selecting a non-`briefing_page` template as a guestlist
    briefing template is rejected; cross-event template selection rejected.
  - Type-immutability: changing `type` is rejected once a guestlist references the
    template; allowed while unreferenced.
  - `guestlists.briefing_template_id` FK: set/clear via guestlist create/update;
    references a same-event active `briefing_page` template; resolver validation
    rejects wrong type/status/event/deleted rows because the FK cannot enforce
    those rules; archiving a referenced template leaves the guestlist row valid, and
    hard-deleting a referenced template is blocked (FK `restrict` + resolver preflight).
  - `template_media` `file_id` validation: wrong-kind, cross-event, cross-workspace,
    or user-scoped file references rejected; valid event-scoped media accepted;
    URLs/storage keys never returned.
  - Permission enforcement: writes rejected without `event.templates.manage`;
    reads rejected without `event.view`; ownership chain verified; archived-event
    mutations rejected.
  - Activity rows (`template.*`, `template.media_added/removed`) with `file_id`s
    only and **no URLs/secrets** in metadata.
- Dashboard logic-only (`*.test.ts`): template-filter helper; content-media diff
  reducer. No JSX/render tests; **no rendering tests** (rendering is out of scope).
- Manual: create templates per type; edit content + insert media (file_id embedded,
  no preview); archive/restore; select a briefing template on a guestlist;
  type-change blocked once referenced; access-denied without `event.templates.manage`;
  loading/empty/error states.

## Resolved Decisions

- **Render preview — removed.** The design's render preview is dropped from the product
  (not deferred): the editor is edit-only and `template.previewed` is not introduced.
- **Variable/condition validation — authoring only.** The editor authors variable tokens
  and conditional-content visibility rules as references/definitions; the persisted
  `TemplateDocument` is strictly validated (typed blocks, safe hrefs, type-scoped blocks),
  but full variable/condition *resolution* and its validation are deferred to the
  rendering specs.
- **`event.templates.view` — not introduced.** Reads gate on `event.view`; the docs name
  only `event.templates.manage`.
- **`reusableTemplates` feature flag — reserved.** `packages/billing/src/plan-catalog.ts`
  exposes a Scale-tier `reusableTemplates` feature; event templates are not
  workspace-reusable in MVP, so creation is not gated by it. The flag is reserved for a
  future workspace template library.

## Rollout/Migration Notes

- New `templates` table + `template_type`/`template_status` enums via
  `pnpm db:generate`; additive, no backfill. Add the `template_media` value to
  `files_kind` (additive enum value) and update the file scope check, GraphQL
  enum, validation, mapper, and permission branch. Add the FK to the existing
  `guestlists.briefing_template_id` column. Re-export schema/enums from their
  `index.ts` before generating.
- New permission key `event.templates.manage`: extend the catalog +
  `OPERATIONAL_EVENT_PERMISSION_KEYS`; assign to seeded roles; add to the dashboard
  role-permission editor allowlist.
- New activity types: extend `activityTypeValues`; verify the metadata denylist
  still passes (`file_id`s allowed; URLs/storage keys rejected).
- Run `pnpm codegen`, `pnpm typecheck`, `pnpm test` + `pnpm test:integration`
  (needs `TEST_DATABASE_URL`), and `pnpm verify` before shipping.
- Depends on `0004` (files infra), the events domain, and `0026` (adds the FK to
  the existing `briefing_template_id` column and the guestlist write path).
  Independent of `0029`/`0030`; can ship in parallel. `0032` consumes
  `order_page`/`order_email` templates by id and extends the type-immutability
  reference check to orders; the future Briefing Pages spec renders
  `briefing_page` templates.
