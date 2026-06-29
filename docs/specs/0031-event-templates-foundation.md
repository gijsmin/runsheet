# 0031 — Typed Block-Based Template Editor (Event Templates)

## Status

**active draft** — reconciled to code on 2026-06-28. This is the **canonical spec for the typed, block-based template editor**.

It **supersedes** the earlier framing (scope frozen 2026-06-22) that the editor is "edit-only," "renders nothing," that "render preview is removed from the product," and that "conditions are never evaluated." Those statements no longer match the codebase: the strict `TemplateDocument` model, the dashboard editor, the briefing render pipeline ([0037](0037-external-briefing-page.md)), conditional **evaluation**, and template assignment ([0038](0038-template-assignment-and-guestlist-segment-matching.md)) are **built**. Per the source-of-truth rule (code wins for implemented behavior), the docs are reconciled to code.

This rewrite adds the **formalization layer** on top of the shipped foundation — template definitions, the block-category taxonomy, block capabilities, required/default blocks, required-block validation, the email subject field, hybrid locked-action blocks, type-locked-at-creation, and real preview — and corrects the **order surfaces** to be partner **worksheet** semantics, not payments.

See the prior plan history in [docs/tasks/template-editor-implementation-plan.md](../tasks/template-editor-implementation-plan.md) (rewritten alongside this spec).

## Context

Event templates drive the operational surfaces an event uses to communicate with attendees and partners: attendee **briefing pages**, **attendee emails**, partner **order worksheets** (the external order portal), and partner **order emails**. The four template types are closed: `briefing_page`, `attendee_email`, `order_page`, `order_email`.

The foundation shipped: the `templates` table, the `template_type`/`template_status` enums, the strict `TemplateDocument` + typed `TemplateStyleConfiguration`, the `template_media` file kind, the `event.templates.manage` permission, `template.*` activity, the guestlist briefing write path (now via `template_assignments`, [0038](0038-template-assignment-and-guestlist-segment-matching.md)), and a dashboard-local Tiptap-backed editor that persists a Zod-validated `TemplateDocument`. Briefing rendering shipped separately ([0037](0037-external-briefing-page.md)) with variable resolution, **conditional evaluation**, media/style resolution, a typed render model, and an external typed-block renderer.

What is **missing** is the **product formalization** around that document model: there is no unified per-type template definition, no system/editable/hybrid block category, no per-block capability matrix, no required/default blocks, no required-block validation, no email subject, no hybrid locked-action semantics, and preview was removed from the product rather than wired to the now-existing render path. This spec adds that layer.

**Order correction.** `order_page` is the external **partner order worksheet** (the order portal at `/o/{token}`) where a partner manages their order's attendees, items, dates, and requests and submits to the organizer ([docs/domains/orders.md](../domains/orders.md), [0033](0033-external-order-portal.md)). `order_email` is partner-order **workflow** communication (invitation, updated, approved/rejected, reminder, received-confirmation) carrying event info, instructions, deadline, and a portal link. Neither is a payment/checkout/invoice surface; no payment flow exists in the codebase, and payments are future / out of scope.

## Goals

- **Template definitions.** A single per-type definition (surface, context, requiredBlocks, defaultBlocks, allowedBlocks, allowedVariables, allowedVisibilityRules, capabilities, hasSubject, supportsSectionTitles) that the editor, validator, and renderer all consume — unifying today's separate `variable-catalog`/`condition-catalog`/`block-registry`/`template-type-sets`.
- **Block categories.** Formalize **system / editable / hybrid** per block kind and type.
- **Section editable unit.** A first-class **`section`** container block (`title`, `showTitle`, `visibility`) as the editable card unit in `briefing_page`/`attendee_email`, plus a first-class **`event_header`** briefing system block. `conditional_content` is retained for compatibility but no longer inserted by the editor.
- **Section-level visibility with show/hide.** Visibility is a property of the `section` and gains a `mode: "show" | "hide"` ("Hide if these match").
- **Document normalizer.** A pure `normalizeTemplateDocument(doc, type)` that maps older flat documents to the section-shaped model (consumed by the editor on load; the render path is **dual-shape** and resolves flat or section documents directly), so no destructive content migration is required.
- **Typed block-card editor.** Replace the single-Tiptap-document canvas (with a global rich-text toolbar) with a typed block-card editor: grouped system/required vs editable sections, a selection-driven properties panel, and Tiptap confined to the active rich-text section body.
- **Block capabilities.** A `BlockCapabilities` matrix (removable, movable, duplicateable, contentEditable, titleEditable, styleEditable, visibilityEditable, actionEditable) enforced server-side.
- **Required & default blocks.** Required system/hybrid blocks per type; default blocks seeding a new template; **required-block validation** in `validateTemplateContent`.
- **Hybrid locked-action blocks.** Confirmation/action buttons (attendee email), open-worksheet button (order email), submit action (order page): action URLs server-managed, label/style editable per capability, not removable when required.
- **Email subject.** Add a `subject` to email templates (`attendee_email`, `order_email`).
- **Type locked at creation.** Tighten type immutability from "immutable once referenced" to immutable from creation.
- **Preview.** Reintroduce preview as a first-class capability: **preview as attendee** through the production render path; **preview as partner order** once order rendering exists.
- **Shared rendering seam.** Generalize the briefing render pipeline into a shared `renderTemplate` shape that the consuming surfaces use (briefing today; attendee/order email and order worksheet as future-seam).

## Non-Goals / Out of Scope

- **Invitation response pages.** No `invitation_response_page` template type, external surface, or attendee-invitation domain. If existing docs mention invitation templates, they remain explicitly future/out of scope and are **not** part of this model.
- **Payments / checkout / invoices / carts** for order surfaces. Not in the codebase; future / out of scope; would be owned by the orders domain if ever introduced.
- **Order worksheet rendering** and **attendee/order email render + send.** These are future-seams owned by their consuming specs (Orders [0032](0032-partner-orders-and-internal-review.md)/[0033](0033-external-order-portal.md); an email send path). This spec defines the model, the shared render seam, and preview-as-attendee; it does not build order rendering or the email send pipeline.
- **Template versioning, cross-event cloning, configurable order-worksheet steps.** Future.
- **Hard delete.** Administrative cleanup only.

## Product Docs Consulted

- `docs/product/mvp.md` (§"Event Templates", §"Order Portal", §"Files and Uploads")
- `docs/product/vision.md` (§"Event-level presentation control", §"Order Portal", §"Controlled partner self-service")

## Domain Docs Consulted

- [docs/domains/templates.md](../domains/templates.md) (hub: model, types, definitions, lifecycle)
- [docs/domains/template-blocks.md](../domains/template-blocks.md) (block model, categories, capabilities, required blocks, validation)
- [docs/domains/template-rendering.md](../domains/template-rendering.md) (pipeline, variables, visibility evaluation, preview)
- [docs/domains/briefing-pages.md](../domains/briefing-pages.md), [docs/domains/orders.md](../domains/orders.md) (consuming surfaces; order = worksheet)
- [docs/domains/files.md](../domains/files.md) (`template_media`), [docs/domains/activity.md](../domains/activity.md) (`template.*`)
- [docs/ai/CONVENTIONS.md](../ai/CONVENTIONS.md) (Template Conventions, File Conventions)
- Specs: [0037](0037-external-briefing-page.md) (briefing render), [0038](0038-template-assignment-and-guestlist-segment-matching.md) (assignment), [0032](0032-partner-orders-and-internal-review.md)/[0033](0033-external-order-portal.md) (orders/portal), [0030](0030-workspace-partners-and-partner-contacts.md) (partners)

## Design References

Design source: `docs/designs/templates/`. The editor screenshots inform the dashboard surface. With preview reintroduced, the previously "removed" preview screenshots are back in scope as **preview-as-attendee** (production render path), not a mock preview.

| Screenshot | Scope |
|---|---|
| `editor.png`, `editor.scoped-blocks.png`, `editor.variable-picker.png`, `editor.selected-block.png` | in scope |
| `editor.mobile.png`, `editor.insert-block.mobile.png`, `editor.selected-block.mobile.png` | in scope (mobile) |
| `editor.properties.png`, `editor.properties.mobile.png` | in scope (styles + per-type definition) |
| `conditional-dialog.png`, `conditional-dialog.empty-incomplete.png`, `conditional-dialog.mobile.png` | in scope (visibility-rule builder) |
| `editor.locked-template.png` | adapted — type is fixed at creation; required system/hybrid blocks are non-removable; show capability-driven affordances, not a whole-template lock |
| `editor.preview-mode.png`, `editor.preview.mobile.png` | **in scope** — preview-as-attendee through the real render path (reverses the earlier removal) |
| `components.png` | reference only |

## Decisions Applied

- **The typed `TemplateDocument` is the model; Tiptap is editor-only.** Affirmed (built). Persist a strict, versioned, Zod-validated document; never raw Tiptap JSON; validate every save.
- **Four types, closed; type chosen at creation and immutable.** No `purpose`/subtype/category/alias. Type fixes the definition (required blocks + capabilities + allowed variables/visibility + subject), so it cannot change after creation.
- **Template definition registry.** Add a per-type definition in `@runsheet/validation` that unifies the existing catalogs and adds requiredBlocks, defaultBlocks, the capability matrix, `hasSubject`, and `supportsSectionTitles`. Single source of truth for editor + validator + renderer.
- **Block categories + capabilities.** Each block resolves to system/editable/hybrid with a `BlockCapabilities` struct per type. Capability violations are rejected server-side; UI affordances are convenience only. (Keep the existing render-classification `capability` field distinct — see Open Questions on naming.)
- **Section editable unit + section-level visibility.** Editable content is authored as `section` cards (`title`, `showTitle`, `visibility`); visibility is a section property with a `show`/`hide` mode. `briefing_page` gains the `event_header` system block (enforced) alongside `attendee_details`. `conditional_content` stays schema-valid (gains the same `mode`) but is no longer inserted; the normalizer folds legacy flat documents into sections. Content-shape only — no DB migration.
- **Typed block-card editor.** The dashboard editor is rebuilt as a typed block-card editor (no whole-document Tiptap canvas, no global rich-text toolbar); Tiptap is confined to the active rich-text section body and serializes to the strict `TemplateDocument`. Order types (`order_page`/`order_email`) are deferred to a friendly "coming with Orders" state with correct partner-worksheet labels.
- **Required + default blocks; required-block validation.** `validateTemplateContent` enforces required-block presence and capability integrity in addition to today's structural/allow-list/safe-href/size checks.
- **Hybrid locked-action blocks.** Required action blocks (attendee email action button, order email open-worksheet button, order page submit action) cannot be removed and their action URLs are server-managed (`actionEditable: false`, injected at render); label/style/position editable per capability.
- **Email subject.** `attendee_email`/`order_email` have a required, non-empty subject (may contain allowed variables). Add a `subject` column; expose on SDL; validate.
- **Preview reintroduced.** Preview renders the real result through the production pipeline: preview-as-attendee now; preview-as-partner-order once order rendering exists.
- **Visibility rules evaluated at render.** Affirmed (built for briefing). Visibility applies mainly to page/briefing sections; restricted/off for email and order per definition.
- **Order = worksheet.** `order_page` is the partner order worksheet; `order_email` is partner-order workflow email. The worksheet's core behavior is system-managed; the organizer edits surrounding copy. No payment framing.

## Data Model Changes

Built (no change): `templates` table (`id`, `workspace_id`, `event_id`, `type`, `name`, `description`, `content` jsonb `TemplateDocument`, `style_configuration` jsonb, `status`, `created_by_user_id`, `updated_by_user_id`, `archived_at`, `deleted_at`, timestamps); `template_type`/`template_status` enums; `template_media` file kind; `template_assignments` ([0038](0038-template-assignment-and-guestlist-segment-matching.md)).

New:

- **`templates.subject`** (text, nullable). Required (non-empty) for `attendee_email`/`order_email` at validation; null/ignored for page types. Additive column.
- **Template definition + capability registry** in `@runsheet/validation`: a per-type `TemplateDefinition` (surface, context, requiredBlocks, defaultBlocks, allowedBlocks, allowedVariables, allowedVisibilityRules, capabilities, hasSubject, supportsSectionTitles) and a `BlockCapabilities` type + per-type matrix. No React/Tiptap in shared. This unifies `variable-catalog.ts`, `condition-catalog.ts`, `block-registry.ts`, `block-configs.ts`, `template-type-sets.ts`.
- **Section model (jsonb content only — no DB-column migration).** New block kinds `section` (container; `attrs: { title?, showTitle, visibility? }`) and `event_header` (briefing system block) in the strict `TemplateDocument`; `section.attrs.visibility` (and `conditional_content.attrs`) gain `mode: "show" | "hide"`. These are content-shape changes inside the existing `content` jsonb column — **no Drizzle schema/column change**. Older flat documents are migrated by the pure `normalizeTemplateDocument(doc, type)` (applied on editor load; the render path is dual-shape and resolves flat documents directly) + reseeded demo data; a persisted SQL backfill is **not** required (and, if ever wanted, its body is author-written per the migration write-fence). The only additive column remains `subject`.

## API or Handler Changes

Built (no change): `apps/api/src/modules/templates/` CRUD (`create`/`update`/`archive`/`restore`), `Event.templates(filter)`, `template(id)`, assignment mutations; authorization `requireAuth → ownership chain → requireEventPermission("event.templates.manage")` for writes / `event.view` for reads → `assertEventEditable` → validate → mutate + `recordActivity` in one transaction.

New:

- **`subject`** added to `Template` type and `Create/UpdateTemplateInput`; `create`/`update` validate it for email types. Run `pnpm codegen`.
- **Validation extension** — `validateTemplateContent(content, type)` enforces required blocks + capabilities (in `@runsheet/validation`), consumed by both mutations and (pre-render) the render pipeline.
- **Default blocks on create** — when content is omitted, seed the type's `defaultBlocks` (including required system/hybrid blocks).
- **Type immutability** — reject any `type` change on update (not only when referenced).
- **Shared `renderTemplate` seam** — generalize `apps/api/src/modules/briefing/render/*` into a shared shape keyed by the template definition; briefing delegates to it. Order/email surfaces consume it when they ship (future-seam).
- **Preview-as-attendee** — an internal, authorized seam that runs the production pipeline for a selected attendee (extends the briefing internal preview to attendee email).

## Permissions

No new keys. Writes require `event.templates.manage` (Owner/Admin/Event Manager); reads require `event.view`; archived event ⇒ read-only. Preview is an internal authorized action gated by existing event/briefing permissions for the surface.

## Activity Log

No new activity types required for formalization. `template.created/updated/archived/restored` and `template.media_added/removed` are built. A subject change is recorded as a bounded `{ field: { changed: true } }` (free text never raw); `content` changes likewise. Render/preview do not emit `template.previewed` (no such type).

## File Handling, If Relevant

Unchanged. Template media: kind `template_media`, event-scoped, referenced by `file_id` only; validated on create/update; resolved to derived URLs at render time; `storage_key`/URLs never returned to clients.

## Token/Code Handling, If Relevant

No template-owned tokens. Hybrid action URLs are produced by the consuming surface at render time from that surface's tokens (attendee briefing code; order portal token), never stored in template content or activity metadata.

## Validation Rules

(Authoritative detail in [docs/domains/template-blocks.md](../domains/template-blocks.md) §"Validation Rules and Error States".)

- `name`: required, 1–120 chars, case-folded unique per `(event_id, type)`.
- `type`: one of the four; required on create; **immutable** thereafter.
- `subject` (email types): required, non-empty; allowed variables only.
- `content`: strict `TemplateDocument` valid for the type — allowed blocks/variables/conditions, safe hrefs, size/depth caps, **required system/hybrid blocks present** (incl. `event_header` + `attendee_details` for `briefing_page`), **section structure** (`section` top-level only, never nested, body excludes section/system/hybrid; `section.attrs.visibility` valid incl. `mode`), capability integrity (no removing non-removable blocks, no editing locked action URLs), valid `template_media` references.
- `style_configuration`: optional typed config; unknown keys rejected.
- Error states: `MISSING_REQUIRED_BLOCK`, `BLOCK_NOT_ALLOWED_FOR_TYPE`, `CAPABILITY_VIOLATION`, `INVALID_VARIABLE`, `INVALID_CONDITION`, `UNSAFE_HREF`, `INVALID_MEDIA_REFERENCE`, `MISSING_SUBJECT`, `DOCUMENT_TOO_LARGE`/`DOCUMENT_TOO_DEEP`.

## State Transitions

- **Type:** set at creation, immutable thereafter.
- **Status:** `active → archived` (`archiveTemplate`), `archived → active` (`restoreTemplate`), idempotent. Soft-delete (`deleted_at`) is administrative; a referenced template cannot be hard-deleted (FK `restrict` + preflight), archive allowed.
- Mutations under an archived event are rejected.

## UI Notes

The editor is **rebuilt** as a typed block-card editor (`apps/dashboard/src/modules/templates/editor/`), replacing the single-Tiptap-document canvas + global toolbar:

- **Canvas = a React list of typed block cards** from `TemplateDocument.content`, grouped "SYSTEM · REQUIRED" (system/hybrid) vs "SECTIONS · EDITABLE" (sections + standalone editable blocks, drag-to-reorder). No global rich-text toolbar.
- **Tiptap only inside the active rich-text `section` body**; an inline floating toolbar appears only while a text block is active (desktop floating, mobile docked). On load, content passes through `normalizeTemplateDocument`.
- **Selection-driven right panel:** no selection → Template styles; `section` → section settings (title, show-title toggle, visibility picker, arrange); system block → "Managed by Runsheet" panel (no delete); hybrid action → action-button settings (label/style/alignment; action locked).
- Drive add/remove/move/duplicate/style/visibility affordances from the block's `BlockCapabilities` for the template's type. Required system/hybrid blocks render as **non-removable**; reordering disabled where `movable: false`.
- **Hybrid action blocks**: editable label/style/position per capability; the action URL is not user-editable (no href field; show it as system-managed).
- **Subject field** for email types; **section titles** (with a per-section show-on-page toggle).
- **Visibility**: a simple right-panel "Who should see this section?" audience picker (Everyone / guestlists) + a separate **Custom visibility** dialog (rule type incl. "Hide if these match", condition rows, summary).
- **Mobile**: no global toolbar; block actions/settings/add/visibility open as bottom sheets; contextual inline toolbar only when editing text; sticky save bar.
- **Order types deferred**: `order_page`/`order_email` open in a friendly "coming with Orders" state with correct "Partner worksheet" labels (no payment framing, no faked worksheet blocks).
- **PreviewAsDialog**: select a real attendee (now) / partner order (future) and render through the production path; clearly marked as preview; respects scope and "unavailable" states.
- Keep the live style/width canvas preview (CSS `--tpl-*`) as a separate authoring aid (not a content render).
- Permission-aware affordances; i18n keys + design-system tokens only; reuse `@runsheet/ui`.

## Test Plan

- **Shared/backend unit:** template-definition lookups; `BlockCapabilities` resolution per type; required-block validation (present/missing); capability-violation rejection (remove non-removable, edit locked action, illegal visibility); subject validation; safe-href; media `file_id` extraction/diff.
- **Backend integration:** create seeds default blocks incl. required; update rejects removing required blocks / editing locked actions / changing type; email types require subject; workspace/event isolation; type-compatibility at selectors; `template_media` validation; activity rows carry no URLs/secrets.
- **Rendering:** required-block validation before render (missing → unavailable); variable resolution by context; visibility evaluation; server-managed action-URL injection; media resolution; preview-as-attendee matches production output.
- **Migration:** additive `subject`; required-block backfill (guarded) leaves valid documents; existing strict documents unchanged.
- **Dashboard logic-only:** capability→affordance mapping; required-block guard; subject field reducer. No JSX/render tests.

## Migration / Rollout Notes

- **Additive `subject` column** via `pnpm db:generate` (migrations write-fenced — the SQL body is authored by the user). Backfill empty; enforce non-empty for email types at validation/send.
- **Template definitions + capabilities** are code/registry changes in `@runsheet/validation` — no data migration; stored content is already a strict `TemplateDocument` (no Tiptap→blocks migration).
- **Section model is content-shape only.** `section`/`event_header`/visibility-`mode` live in the `content` jsonb — **no Drizzle/column change**. Older flat documents are migrated by `normalizeTemplateDocument` on editor load (idempotent); the render path is dual-shape and resolves flat documents directly, plus reseeded demo data; no persisted SQL backfill is required. If a one-off backfill is ever wanted, its SQL is author-written (write-fence).
- **Required-block backfill (decision pending — see Open Questions):** existing templates created before required blocks may lack them. Options: (a) a guarded migration that inserts missing required system/hybrid blocks per type; (b) enforce on next edit + treat as unavailable at render until fixed. Recommend (a) for shipped types (briefing) and (b) for not-yet-rendered types.
- **Type immutability** tightened to creation-time; only future type-change attempts are blocked; existing rows unaffected.
- **No new permission keys / activity types.** Run `pnpm codegen`, `pnpm typecheck`, `pnpm test` + `pnpm test:integration` (needs `TEST_DATABASE_URL`), `pnpm verify`, `pnpm ai:check`.
- **Dependencies:** builds on [0037](0037-external-briefing-page.md) (render pipeline), [0038](0038-template-assignment-and-guestlist-segment-matching.md) (assignment). Order worksheet/email rendering + send depend on Orders [0032](0032-partner-orders-and-internal-review.md)/[0033](0033-external-order-portal.md) and an email send path (future-seam).

## Open Questions

- **Attendee-email render + send — BUILT (Phases 3A–3E).** `renderTemplate`/`renderAttendeeEmailTemplate` produce the subject + email-safe HTML + plain text via a standalone inline-style serializer driven by the template's own style (`packages/email`'s React-Email path stays for system mail); `enqueuePrerenderedEmail` queues through the **existing** outbox + worker (no new model/table); `sendAttendeeTemplateEmail` + the dashboard "Send email" action drive it. The action URL is the attendee's server-managed `/b/{accessKey}` link, injected at send (never an author href).
- **Order rendering.** `order_page` worksheet rendering and `order_email` render/send depend on Orders ([0032](0032-partner-orders-and-internal-review.md)/[0033](0033-external-order-portal.md), draft); `order.*` variables stay a forward-seam until then.
- **Required-block backfill — DECIDED: not needed now.** The required-block model ships only on this (unmerged) branch; dev/prd run prior digests, new templates are created compliant (`createDefaultDocument` + create/update validation), and any pre-enforcement document degrades safely to `MISSING_REQUIRED_BLOCK` at render/preview. Revisit only at merge if real pre-enforcement templates exist; the migration stays write-fenced (SQL authored by the user).
- **`BlockCapability` naming.** The existing render-classification field (`static|container|dynamic_placeholder|future`) collides conceptually with the new affordance `BlockCapabilities`. Decide whether to rename the classification (e.g. `renderClass`).
- **Configurable order-worksheet steps.** MVP order portal steps are fixed (Welcome/Attendees/Items/Submit); whether the `order_page` template ever configures steps is future.
- **Visibility editor.** The scoped right-panel "Shown to" control covers Everyone and guestlist audiences (mapping to `guestlist.id` conditions, single or `any`) + Custom (the detailed-visibility dialog). Visibility now lives on the `section` and supports a **show/hide mode** ("Hide if these match"), and **section titles** with a per-section show-on-page toggle are part of the `section` model (both promoted out of the earlier deferred list). Still deferred: a **richer preset system**; **more audience sources** in the quick picker beyond guestlists (attendee type/status, custom fields, assigned items, dates) — surfaced only when backed by the existing condition catalog.

## History

- 2026-06-22: prior plan froze a greenfield, edit-only, render-removed scope. Superseded by this rewrite (2026-06-28) after reconciling docs to the shipped editor + briefing render + conditional evaluation, and after the order-as-worksheet correction. The four-type enum, no-`purpose`/subtype, integrity-not-locking (archive allowed / delete blocked while referenced), config-driven editor core, and minimal-Tiptap decisions carry forward.
