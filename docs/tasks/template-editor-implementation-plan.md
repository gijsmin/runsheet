# Template Editor — Implementation Plan

Status: **planned** — scope frozen 2026-06-22. Greenfield build of event templates + a dashboard-local structured editor. No runtime rendering or preview.

Task directory: [`docs/tasks/0031-event-templates/`](0031-event-templates/README.md)
Source spec (to be rewritten/promoted in task 01): [`docs/specs/0031-event-templates-foundation.md`](../specs/0031-event-templates-foundation.md)
Validation record: [`docs/specs/validation/0031-event-templates-foundation.validation.md`](../specs/validation/0031-event-templates-foundation.validation.md)

---

## 1. Audit summary (validated against the repo)

The 0031 spec is a **draft, formally deferred, and entirely unbuilt**. Confirmed by three independent audits + the spec's validation record (25/27 acceptance criteria Missing).

| Area | State |
|---|---|
| `templates` table / `template_type` / `template_status` enums | **missing** |
| `content` / `style_configuration` columns, `templates.repo.ts` | **missing** |
| `template.schema.graphql`, `apps/api/src/modules/templates/` | **missing** |
| `template_media` file kind, `event.templates.manage` permission | **missing** |
| `template.*` activity types, validation schemas | **missing** |
| `guestlists.briefing_template_id` | **inert forward-seam** — nullable column, **no FK, no write path** (`packages/database/src/schema/guestlists.ts:41`) |
| Dashboard `templates/index.tsx` | **placeholder** (`EventSectionPlaceholder`) |

**Reusable assets (do not rebuild):** `apps/dashboard/src/modules/files/api/use-file-upload.ts` (presigned PUT → `fileId`); `apps/dashboard/src/components/layout/workspace-detail-layout.tsx` + the `{-$param}` master-detail route family; `apps/dashboard/src/lib/deferred-dirty-action.ts` (unsaved-changes guard); `@runsheet/ui` primitives (Sheet/bottom-sheet, Tabs, Popover, Combobox, Select, DropdownMenu, ToggleChip, ColorPicker, AlertMessage); `gql.tada` + urql; `useTranslation()`. Backend pattern to mirror: `apps/api/src/modules/guestlists/mutations/create-guestlist.ts`; repo split: `packages/database/src/repositories/guestlists/`; media validation helper: `apps/api/src/modules/files/helpers/linking.ts` (`loadLinkableFile`).

**Entity readiness (drives real vs forward-seam variables):** `event / guestlist / attendee / attendee.customField / assignedItems / credential / partner` are **shipped**; **orders (0032/0033) are draft → `order.*` is a forward-seam**; no attendee/partner email send pipeline exists.

---

## 2. Spec ↔ design reconciliation

| Conflict | Design | 0031 spec | Resolution |
|---|---|---|---|
| Rendering / preview | Render-preview tab, resolved values | "renders nothing" | **Removed from the product** (not just deferred). Editor is edit-only; no `renderTemplatePreview`, no `template.previewed`, no sample selectors. A device/viewport width simulator is a separate authoring aid that ships. |
| Variables | merge-field picker | resolution out of scope | **Authoring only.** Picker inserts `{type:"variable",attrs:{scope,key}}` reference tokens; pills render catalog labels, never resolved values. |
| Style controls | product-facing styles | "no fixed style-config schema" | **Typed simple config** (§4) stored in the loose JSON column. Global styles are **previewed live in the editor canvas** (page/content surfaces, accents, borders, width, radius via `--tpl-*` CSS vars); this editor preview is not runtime rendering, which stays deferred. |
| Structured blocks | static + dynamic blocks, block config | "advanced editor behavior out of scope" | **In scope as typed storage.** Dynamic blocks render editor placeholders; no data fetch/resolution. |
| Conditional content | Visibility-rule blocks | "not part of MVP" | **Authoring in scope** as typed storage: a `conditional_content` block stores rule *definitions* (logic + conditions) and editable children; conditions are never *evaluated* here (deferred to rendering). |
| Locked template | "Template locked — type & structure" | type immutable when referenced | **No locking.** Type stays editable; show "Referenced by N" indicator only. Integrity instead (§5). |
| Removal while referenced | — | FK `set null` | **Integrity guard.** FK `onDelete: restrict` + preflight: **delete blocked while referenced**; archive allowed (domain doc: archived keeps existing references valid). |
| Duplication | per-block duplicate | future | **Block-level duplicate in scope** (in-document edit); **template-level duplication future.** |

Already resolved (2026-06-17), carried forward: render preview removed (not deferred); variable validation deferred; no `event.templates.view`; `reusableTemplates` reserved; build the feature.

---

## 3. The four template types (final, closed)

```ts
type TemplateType = "briefing_page" | "order_page" | "attendee_email" | "order_email";
```

No `purpose`/subtype/category/alias — purpose is the template `name` + the surface that selects it. `status: active | archived`. **All four types are creatable in v1** as stored editor templates (author / edit / save any of them). Only `briefing_page` has a **live consumer** (`guestlists.briefingTemplateId`); `order_page`, `attendee_email`, and `order_email` are authorable but **not selectable by any runtime flow** until their consuming specs (orders, attendee email) ship.

---

## 4. Architecture (summary)

- **Editor: Tiptap, dashboard-local.** No `@runsheet/editor` / `packages/editor`. Implementation under `apps/dashboard/src/modules/templates/editor/` (`core/ extensions/ components/ adapters/ registries/`). The core is **config-driven** — props `{ templateType, content, variableCatalog, blockRegistry, styleConfiguration, readOnly, uploadHandler, onChange, onSelectionChange }` — and hardcodes no domain/GraphQL/route/mutation dependencies; the templates module composes those around it.
- **Tiptap is an implementation detail.** Persist a strict, Zod-validated `TemplateDocument`, never raw Tiptap JSON. Adapter boundary: `templateDocumentToTiptapDoc` / `tiptapDocToTemplateDocument` (dashboard) over `parseTemplateDocument` / `validateTemplateContent(content, type)` (shared). **Every save passes through validation.**
- **Minimal Tiptap extensions:** Document, Paragraph, Text, Heading (allowed levels), Bold, Italic, Link, History; lists only if in the v1 toolbar; Placeholder if needed; custom `variable` + block nodes. No blind StarterKit; no tables/collab/mentions/typography/code-block/dropcursor/gapcursor/task-lists/text-align/underline/strike/highlight/color/image-resize/AI.
- **Shared in `@runsheet/validation` only:** `TemplateDocument` + `TemplateStyleConfiguration` schemas, type constants, the per-type allow-list data the backend validator needs (variable keys + block kinds + per-block `configSchema`), `validateTemplateContent`, `parseTemplateDocument`, `extractTemplateMediaFileIds`, `diffTemplateMedia`. No React/Tiptap in shared.
- **Type-scoped catalog & registry** (per-type allowed variables/blocks; capabilities `static | dynamic_placeholder | future`; dynamic blocks are placeholders; email types restricted to email-safe blocks).
- **Simple style config (Zod):** `{ version:1, pageBackground, contentBackground, accentColor, textColor, mutedTextColor, borderColor, contentWidth, cardRadius, paddingDensity? }`. Everything else deferred.
- **Backend (storage only):** enums + `templates` table + repo + SDL + module + CRUD mutations mirroring `create-guestlist.ts` (`ctx.db.transaction(async ({repos})=>…)`); `template_media` file kind; `event.templates.manage` permission; `template.*` activity; guestlist `briefingTemplateId` FK (`onDelete: restrict`) + validated write path. No order template-id columns (orders own those later). No render/preview query.

---

## 5. Permissions & integrity

Reads `event.view`; writes `event.templates.manage` (Owner/Admin/Event-Manager). Archived event ⇒ read-only. **Referenced by a guestlist:** show "Referenced by N"; name/content/style editable; **type change blocked; delete blocked; archive allowed** (existing references stay valid). Briefing selection is a guestlist write (`guestlist.update`) validated same-event/`briefing_page`/active/non-deleted; selection queries return only active compatible templates.

---

## Design references

Source directory: `docs/designs/templates/`

Screenshots:
- `docs/designs/templates/components.png`
- `docs/designs/templates/editor.png`
- `docs/designs/templates/editor.locked-template.png`
- `docs/designs/templates/conditional-dialog.png`
- `docs/designs/templates/conditional-dialog.empty-incomplete.png`
- `docs/designs/templates/conditional-dialog.mobile.png`
- `docs/designs/templates/editor.preview-mode.png`
- `docs/designs/templates/editor.properties.png`
- `docs/designs/templates/editor.scoped-blocks.png`
- `docs/designs/templates/editor.variable-picker.png`
- `docs/designs/templates/editor.selected-block.png`
- `docs/designs/templates/editor.mobile.png`
- `docs/designs/templates/editor.preview.mobile.png`
- `docs/designs/templates/editor.insert-block.mobile.png`
- `docs/designs/templates/editor.properties.mobile.png`
- `docs/designs/templates/editor.selected-block.mobile.png`

Per-screenshot scope is the matrix in §6.

---

## 6. Screenshot scope matrix

| Screenshot | Scope | Notes |
|---|---|---|
| `docs/designs/templates/editor.png` | in scope | Main desktop editor |
| `docs/designs/templates/editor.scoped-blocks.png` | in scope | Type-scoped insert menu |
| `docs/designs/templates/editor.variable-picker.png` | in scope | Authoring-only, type-scoped |
| `docs/designs/templates/editor.selected-block.png` | in scope | Selected block + config |
| `docs/designs/templates/editor.mobile.png` | in scope | If mobile shell built |
| `docs/designs/templates/editor.insert-block.mobile.png` | in scope | If mobile shell built |
| `docs/designs/templates/editor.selected-block.mobile.png` | in scope | If mobile shell built |
| `docs/designs/templates/editor.properties.png` | partial | Simplified styles only |
| `docs/designs/templates/editor.properties.mobile.png` | partial | Simplified styles only |
| `docs/designs/templates/editor.locked-template.png` | replaced | Referenced indicator, not a lock |
| `docs/designs/templates/conditional-dialog.png` | in scope | Visibility-rule builder |
| `docs/designs/templates/conditional-dialog.empty-incomplete.png` | in scope | Empty / incomplete-rule states |
| `docs/designs/templates/conditional-dialog.mobile.png` | in scope | Mobile sheet |
| `docs/designs/templates/editor.preview-mode.png` | removed | Render preview dropped from product |
| `docs/designs/templates/editor.preview.mobile.png` | removed | Render preview dropped from product |
| `docs/designs/templates/components.png` | reference only | Component inventory |

Every design PNG in `docs/designs/templates/` is referenced above; frontend tasks 09–12 cite the specific screenshots they implement, and task 13 runs manual QA over all of them.

---

## 7. Epic → task map

| Task | Layer | Topic |
|---|---|---|
| [01](0031-event-templates/01-spec-rewrite-and-scope-freeze.md) | docs | Spec rewrite & scope freeze |
| [02](0031-event-templates/02-shared-validation-contracts.md) | shared | Shared Zod validation contracts |
| [03](0031-event-templates/03-template-types-variable-catalog-block-registry.md) | shared + frontend | Types, variable catalog, block registry |
| [04](0031-event-templates/04-backend-schema-enums-repositories.md) | backend | Schema, enums, repositories |
| [05](0031-event-templates/05-graphql-module-crud-validation.md) | backend | GraphQL module, CRUD, validation |
| [06](0031-event-templates/06-permissions-and-activity.md) | backend | Permissions & activity |
| [07](0031-event-templates/07-template-media-and-files.md) | backend | Template media & files |
| [08](0031-event-templates/08-guestlist-integration.md) | backend + frontend | Guestlist briefing integration |
| [09](0031-event-templates/09-dashboard-templates-shell.md) | frontend | Dashboard templates shell |
| [10](0031-event-templates/10-dashboard-local-editor-core.md) | frontend | Dashboard-local editor core |
| [11](0031-event-templates/11-properties-and-styling.md) | frontend + design-system | Properties & styling |
| [12](0031-event-templates/12-responsive-mobile.md) | frontend | Responsive / mobile |
| [13](0031-event-templates/13-testing-and-qa.md) | shared + backend + frontend | Testing & QA |
| [14](0031-event-templates/14-documentation.md) | docs | Documentation |

Order: 01 → 02 → 03 → 04 → 05 → {06, 07, 08} → 09 → 10 → 11 → 12 → 13 → 14.

---

## 8. Scope guardrails (apply to every task)

Backend authorization mandatory; workspace isolation server-side; `ctx.repos.*` + `ctx.db.transaction(async ({ repos }) => …)`; mirror `create-guestlist.ts`. **Store structure + references only** (no resolved values/URLs/HTML). **No** runtime rendering/preview/`renderTemplatePreview`/`template.previewed`/email-send. **No** `purpose`/subtype, **no** types beyond the four. **Editor dashboard-local** — no `@runsheet/editor`/`packages/editor`. **Minimal Tiptap** (no blind StarterKit/unused extensions). **Config-driven core** — no hardcoded domain/GraphQL/route/mutation deps. **Zod-validate every save; no arbitrary JSON persisted.** No new service/facade layer; existing module boundaries. No hand-editing generated files (`pnpm codegen`/`db:generate`); migrations write-fenced (SQL body authored by the user). i18n keys + design-system tokens only; reuse `@runsheet/ui`; avoid `any`; small typed files.

---

## 9. Verification

`pnpm codegen && pnpm typecheck` → `pnpm test` + `pnpm test:integration` (disposable PG on :55432; needs `TEST_DATABASE_URL`) covering CRUD, type-scoped validation, permissions, workspace/event isolation, referenced integrity (delete-blocked / archive-allowed), guestlist selection, `template_media` validation, activity (no URLs/storage keys) → dashboard: per-type pickers/menus, dynamic-block placeholders never fetch, save-through-validation, archive/restore, read-only without `manage`, mobile sheets, keyboard/focus → `pnpm verify` → manual QA over every screenshot.
