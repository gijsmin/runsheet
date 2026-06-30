# Domain: Templates

## Purpose

A template is an event-level, **typed**, block-based operational content record for event teams.

Templates drive the operational surfaces an event uses to communicate with attendees and partners: attendee briefing pages, attendee emails, partner order worksheets (the external order portal), and partner order emails. A template defines the **content and presentation** of one of those surfaces; the domain that uses the template decides **who** may see its output.

This is a **controlled operational template system**, not a general-purpose CMS, website builder, page builder, or marketing-page editor. Every template is constrained by its type: the type fixes which surface it renders to, which data context it resolves against, which blocks are required, which blocks may be added, which variables and visibility rules are allowed, and what each block may do.

### Architecture at a glance (read this first)

- **The persisted content is a strict, versioned `TemplateDocument`** — a typed tree of blocks (`BlockNode[]`), validated on every write (`@runsheet/validation`). It is the source of truth for template content.
- **The dashboard editor is a typed block-card editor, not a rich-text document editor.** The canvas is a React list of typed block **cards** driven by `TemplateDocument.content` (grouped "system/required" vs "editable sections"), with a selection-driven properties panel. There is **no global rich-text toolbar**. **Tiptap is an editor runtime confined to the body of the rich-text `section` being edited** — it never owns the whole canvas — and an inline floating toolbar appears only while a text block is active. Each section body round-trips to the strict `TemplateDocument` (no whole-document Tiptap doc); raw Tiptap JSON is never persisted. On load, older flat documents are passed through `normalizeTemplateDocument` to the section-shaped model.
- **Rendering is real and owned by the consuming surfaces.** Attendee briefing pages already render through a typed render pipeline ([0037](../specs/0037-external-briefing-page.md)); the same pipeline generalizes to the other surfaces. Rendering resolves variables against the allowed context and **evaluates** visibility rules. See [docs/domains/template-rendering.md](template-rendering.md).
- **The block model is typed and capability-driven.** Each block belongs to a category (system, editable, hybrid) and carries capabilities (removable, movable, editable, …). See [docs/domains/template-blocks.md](template-blocks.md).

> **Status note (2026-06-28).** This doc describes the current model after reconciling the docs with the shipped code. The earlier "edit-only, renders nothing, preview removed, conditions never evaluated, Tiptap JSON is the source of truth" framing is **superseded** — the editor, the strict document model, briefing rendering, and conditional evaluation are built. The genuinely new work is the **formalization layer** (template definitions, block categories, capabilities, required-block validation, email subject, hybrid locked-action blocks, real preview). See [0031](../specs/0031-event-templates-foundation.md) for what is built vs. new vs. future-seam.

## Core Concepts

### Template

A template is a reusable, event-level content and presentation record. It belongs to exactly one event and has exactly one type. It defines what its rendered output looks like; it does not decide who may view that output.

### Template Type

The template type is chosen at creation and **cannot be changed afterwards**. The type determines the template's surface, render context, required and allowed blocks, allowed variables, allowed visibility rules, whether a subject field exists, and the per-block capabilities.

The four types (the closed set; the DB enum is `template_type`):

| Type | Surface | Context | Subject | Visibility rules |
|---|---|---|---|---|
| `briefing_page` | page (external attendee page) | attendee | no | yes (section-level) |
| `attendee_email` | email | attendee | yes | limited (see below) |
| `order_page` | external page / partner order worksheet (portal) | partner order | no | limited (organizer copy only) |
| `order_email` | email | partner order | yes | limited |

A template of one type must not be used where another type is required. Type compatibility is enforced server-side at every selector (a guestlist's briefing assignment must be `briefing_page`; an order's portal template must be `order_page`; an order's email template must be `order_email`).

**Type immutability.** Type is immutable once the template exists. (This tightens the earlier "immutable once referenced" rule: the type is fixed at creation. The chosen type defines the document's required blocks and capabilities, so changing it would invalidate the stored document.) To switch surfaces, create a new template.

### Template Definition

A **template definition** is the per-type contract that the editor, the validator, and the renderer all read. There is one definition per template type. It declares:

- `type`, `label`
- `surface` — `page` | `email` | `portal`
- `context` — `attendee` | `order` (the render context, which bounds the data and variables available)
- `requiredBlocks` — system/hybrid blocks that must be present (validated server-side)
- `defaultBlocks` — the starting document for a new template of this type
- `allowedBlocks` — the blocks that may be added
- `allowedVariables` — the variable scopes/keys allowed in this context
- `allowedVisibilityRules` — the condition sources/operators allowed (or none)
- `capabilities` — the per-block capability matrix for this type
- `hasSubject` — whether a subject field exists (email types)
- `supportsSectionTitles` — whether editable sections may carry titles

Today the per-type allow-lists exist as separate catalogs keyed by `allowedTemplateTypes` (`variable-catalog.ts`, `condition-catalog.ts`, `block-registry.ts`, `template-type-sets.ts`). The **template definition unifies these** and adds required/default blocks and the capability matrix. See [docs/domains/template-blocks.md](template-blocks.md) and [0031](../specs/0031-event-templates-foundation.md).

### Template Block

A template block is one typed node in the `TemplateDocument`. Every block has a `kind` and belongs to a **category**:

- **System** — required, data-driven blocks (for example the briefing `event_header`, the partner order header, `attendee_details`). Usually cannot be removed; may be movable and/or style-editable depending on the type.
- **Editable** — fully user-owned content. The primary editable unit is the **`section`** — a titled, individually-visible card holding a body of rich-text/content blocks (travel & access, parking, contact, etc.); standalone editable blocks (image, divider) may sit between sections. Sections can be added, edited, reordered, duplicated, deleted, and — on page surfaces — given a section-level visibility rule.
- **Hybrid** — locked behavior, editable presentation (for example the attendee email confirmation/action button, the order email "open worksheet" button). The system action and its URL are locked and server-managed; the label, styling, alignment, and position may be editable.

The `section` block (`attrs: { title?, showTitle, visibility? }`, `content: BlockNode[]`) is the persisted editable unit; visibility is a property of the section (the standalone `conditional_content` wrapper is retained for compatibility but no longer inserted). Block kinds, categories, the capability matrix, the section model, and the required system blocks per type are specified in [docs/domains/template-blocks.md](template-blocks.md).

### Template Content (`TemplateDocument`)

Template content is stored as a strict, versioned `TemplateDocument`:

- `type: "doc"`, `version: <n>`, `content: BlockNode[]`.
- Blocks are a typed discriminated union: `section` containers (the editable unit), paragraphs, headings, lists, callouts, buttons, dividers, images, file downloads, map/link blocks, dynamic/data-driven/system blocks (incl. `event_header`), and legacy `conditional_content` containers.
- Inline content uses typed nodes: `text` (with marks bold/italic/underline/link) and `variable` (a `{scope,key}` reference, never a resolved value).
- Inline media is referenced by `file_id` (kind `template_media`), never by a permanent URL.
- Every save is validated against the template type: allowed blocks, allowed variables, allowed conditions, safe hrefs, size/depth caps, and (new) **required-block presence**.

Rendered HTML is **output only** and is never round-tripped back into stored content. Resolution of variables and conditions happens at render time, not in storage. See [docs/domains/template-rendering.md](template-rendering.md).

### Template Subject (email types only)

Email templates (`attendee_email`, `order_email`) have a **subject** field. The subject is part of the template record (not the body document), may itself contain allowed variables for its context, and is required to be non-empty for email templates at validation/send time. Page/portal types (`briefing_page`, `order_page`) have no subject. (`hasSubject` on the template definition.)

### Template Style Configuration

Style configuration controls presentation around the content. It is a typed, versioned config (`TemplateStyleConfiguration`): page/content surfaces, accent/text/muted/border colors, content width, card radius, padding density, content spacing. The editor previews the style live on the authoring canvas via `--tpl-*` CSS variables; the renderer applies the same config to real output. Style configuration carries presentation only — never business rules.

### Template Variables

Template variables are inline `{scope,key}` reference tokens that resolve dynamic data at render time, bounded by the template's render context. Variables must be valid for the template type. A `briefing_page`/`attendee_email` template (attendee context) may reference attendee/event/guestlist/assigned-item scopes; an `order_page`/`order_email` template (partner order context) may reference order/partner/event scopes. Variable availability is the `allowedVariables` of the template definition; resolution is specified in [docs/domains/template-rendering.md](template-rendering.md).

### Visibility Rules

Editable page sections can carry a **section-level visibility rule** (`section.attrs.visibility`): a stored definition of `mode` (show/hide) + `logic` (all/any) + `conditions` ({source, field, operator, value}). `mode: "hide"` ("Hide if these match") inverts the result. Rules are stored as definitions and **evaluated at render time** against the allowed context. Visibility applies mainly to page/briefing sections; it is restricted or unavailable for email and order surfaces by definition. (The legacy `conditional_content` block carries the same shape and is retained for compatibility but is no longer inserted by the editor.) See [docs/domains/template-blocks.md](template-blocks.md) (authoring) and [docs/domains/template-rendering.md](template-rendering.md) (evaluation).

### Template Media

Templates may include uploaded media (banners, logos, inline imagery) referenced from the content by `file_id`. Media files are managed through the [Files domain](files.md):

- Kind `template_media`; event-scoped (`workspace_id`/`event_id` match the template's event; `user_id` null).
- Referenced only by `file_id` inside content nodes — never a permanent URL.
- Rendering resolves each `file_id` to a **stable public URL** (`template_media` is a public-safe kind), embedded the same way for pages, portals, and emails — these URLs never expire, so emailed and editor-embedded images keep loading instead of breaking when a signed URL would have lapsed. The referenced file must have kind `template_media` and belong to the same event, or the reference is rejected.
- A template's content cannot reference media from another event/workspace, nor files of any other kind (`event_image`, `workspace_logo`, `user_avatar`) for inline media.

## Template Types (behavior)

The surface, context, required system blocks, and preview behavior per type. The block-level detail (capabilities, required-block list, hybrid action rules) lives in [docs/domains/template-blocks.md](template-blocks.md).

### Briefing Page (`briefing_page`)

- **Surface:** page (external attendee briefing page; see [docs/domains/briefing-pages.md](briefing-pages.md)).
- **Context:** attendee.
- **Required system blocks:**
  - **Event header** — event identity/branding.
  - **General information** — live attendee/event data: attendee name, partner name, assigned items/accreditation, date.
- **Editable sections** support **titles, rich text, reordering, and visibility rules** — for example guest-list information, travel & access, parking, social safety, sustainability, contact/help.
- **Variables:** attendee/event/guestlist/assigned-item scopes (attendee context).
- **Preview:** **preview as attendee** uses the real render path for a selected attendee.
- **Status:** built and shipped (rendering via [0037](../specs/0037-external-briefing-page.md)); required-block formalization is new.

### Attendee Email (`attendee_email`)

- **Surface:** email.
- **Context:** attendee.
- **Subject:** yes.
- **Body:** a structured email body of blocks (not a numbered briefing page).
- **Required hybrid block — an attendee action block.** Depending on the template definition this is a confirmation button, a briefing button, a ticket/download button, or another attendee action block. The required action block:
  - cannot be removed;
  - can be moved when the definition allows;
  - can be styled when the definition allows;
  - has an **editable label** when the definition allows;
  - has a **locked action URL** that is server-managed and cannot be edited by the user.
- Users can add rich text above and below required action blocks.
- **Variables:** attendee/event scopes (attendee context).
- **Preview:** **preview as attendee** uses the real render path.
- **Status:** authorable today; the attendee-email render + send pipeline is a future-seam (no send path exists yet).

### Order Page (`order_page`) — the partner order worksheet

- **Surface:** external page / partner **order worksheet** (the order portal, opened via an external partner link such as `/o/{token}` — illustrative; the canonical portal route is owned by Orders; see [docs/domains/orders.md](orders.md) and [0033](../specs/0033-external-order-portal.md)).
- **Context:** partner order.
- **What it is:** the external page a partner contact uses to manage their order's attendees and item requests for an event — for example a bar partner managing bar staff, a crew supplier managing crew, a hospitality partner managing accreditations, a production partner managing people and assigned items across specific dates. It is an **operational worksheet**, not a payment/checkout/invoice page.
- **Required system blocks** (system-managed worksheet behavior; the organizer cannot remove the core worksheet):
  - **Partner order header** — order/worksheet context (partner, order code, event).
  - **Order instructions / status block** — organizer instructions and current approval/request status.
  - **Attendee management block** — view/add/edit attendees within the order's rules.
  - **Item assignment block** — assign/request items within allocation.
  - **Date / day assignment block** — where date-specific items apply.
  - **Additional attendee request block** — when enabled by the order.
  - **Additional item request block** — when enabled by the order.
  - **Submit changes / request action block** — submit the worksheet to the organizer.
- The **core worksheet behavior is system-managed and cannot be removed**. The organizer can edit **surrounding explanatory copy** and configure which editable sections/instructions appear. Partner-facing operational data (allocations, statuses, counts) is live/system data and is not manually editable inside template content.
- **Variables:** order/partner/event scopes (partner order context). Attendee-personal variables are out of scope unless the worksheet's own scope provides them.
- **Preview:** **preview as partner order** uses the real render path once order rendering exists.
- **Status:** authorable as a template type today; the worksheet render pipeline and the worksheet system blocks are a **future-seam** — they depend on Orders ([0032](../specs/0032-partner-orders-and-internal-review.md)) and the External Order Portal ([0033](../specs/0033-external-order-portal.md)), which are draft. In MVP the order portal uses a **fixed step set** (Welcome, Attendees, Items, Submit) per [docs/domains/orders.md](orders.md); configurable steps are future. The `order_page` template governs presentation and surrounding copy around that worksheet, not the worksheet mechanics.

### Order Email (`order_email`) — partner order workflow email

- **Surface:** email.
- **Context:** partner order.
- **Subject:** yes.
- **What it is:** workflow communication for a partner order — for example a partner order invitation, an order-updated notice, a request approved/rejected notice, a reminder to complete the worksheet, or confirmation that submitted attendees/items were received. It is **not** a payment request.
- **Required system / hybrid blocks** (as applicable to the definition):
  - **Open order worksheet button** — a hybrid action block whose worksheet/action URL is **locked and server-managed**.
  - **Order status summary** — current order/approval status.
  - **Request status summary** — status of submitted/requested attendees and items.
  - **Deadline / reminder block** — where applicable.
- Users can edit surrounding copy and allowed presentation; the worksheet/action URL is locked.
- **Variables:** order/partner/event scopes (partner order context).
- **Preview:** **preview as partner order** uses the real render path once order rendering exists.
- **Status:** authorable today; render + send is a future-seam (depends on Orders + the email send path).

> **Order surfaces are presentation, not payments.** Do not describe `order_page`/`order_email` around payments, checkout, invoices, carts, or payment buttons. No payment-specific order flow exists in the codebase. If payment is ever introduced it is explicitly **future / out of scope**, and the orders domain ([docs/domains/orders.md](orders.md)) would own it.

## Ownership and Boundaries

### Event Boundary

A template belongs to exactly one event. Templates cannot be shared across events in MVP. Guestlists and orders may only reference templates from the same event.

### Workspace Boundary

A template belongs to a workspace indirectly through its event. Workspace membership and event access determine whether an internal user can view or manage a template. Templates are not workspace-level records.

### Type Boundary

A template must be used only for its matching type. Selectors validate event ownership and type compatibility before applying a template.

### Authorization Boundary

Templates do not grant access to anything. The domain that uses a template controls who can view its rendered output — guestlists/attendee briefing codes for briefing pages, order portal tokens for the partner worksheet, recipient lists for emails.

## Lifecycle

### Template Creation

A template is created inside an event by a user with `event.templates.manage`. Required initial data: event, **type** (locked thereafter), name. Common additional data: description, subject (email types), initial content, style configuration. On create, the template is seeded with the type's `defaultBlocks` (including its required system/hybrid blocks).

### Template Update

A template can be updated by a user with `event.templates.manage`. Typical updates: rename, edit subject (email types), edit content, edit style configuration, archive/restore. **Type cannot be changed.** Required system/hybrid blocks cannot be removed and their locked actions cannot be edited; updates that violate the type's required-block rules are rejected server-side.

### Template Status

- `active`
- `archived`

Deletion is represented separately from status. A template may be archived if it should no longer be selectable for new use but must remain valid for existing references and history. Soft-deletion (`deleted_at`) is administrative cleanup, not a product action.

### Template Archive and Deletion Safety

Archiving keeps existing references valid (a guestlist/order that already points at the template keeps working). A template referenced by a guestlist (and, once orders ship, by an order) cannot be hard-deleted (FK `onDelete: restrict` + resolver preflight); archive is allowed.

### Template Duplication

Block-level duplication (duplicating a block inside a document) is supported where the block's capability allows it. Template-level duplication and cross-event cloning are future capabilities.

## Data Model Notes

### Template Record

Fields (current `templates` table):

- `id`, `workspace_id`, `event_id`
- `type` (`template_type`), `name`, `description`
- `content` (jsonb — strict `TemplateDocument`)
- `style_configuration` (jsonb — typed `TemplateStyleConfiguration`, nullable)
- `status` (`template_status`), `created_by_user_id`, `updated_by_user_id`
- `archived_at`, `deleted_at`, `created_at`, `updated_at`

Indexes: unique `(event_id, type, lower(name))`; lookup index `(event_id, type, status, deleted_at)`.

**New (formalization, [0031](../specs/0031-event-templates-foundation.md)):** a `subject` column (nullable; required for email types via validation). `workspace_id` is denormalized; `event_id` is the ownership source. `type` is set on create and immutable thereafter.

### Template Assignment

Which template fills a given slot is resolved through `template_assignments` (event/guestlist precedence), not a direct FK on the consuming record for briefing. See [docs/domains/briefing-pages.md](briefing-pages.md) and [0038](../specs/0038-template-assignment-and-guestlist-segment-matching.md). Orders reference their `order_page`/`order_email` templates by id on the order record (owned by Orders [0032](../specs/0032-partner-orders-and-internal-review.md)).

## Important Behaviors

### Creating a Template

- User authenticated, with active workspace membership and event access.
- User has `event.templates.manage`.
- Template belongs to the selected event; `type` is a valid type.
- Content is a valid `TemplateDocument` for the type (allowed blocks/variables/conditions; required blocks present; safe hrefs).
- Email types require a non-empty subject.
- Activity recorded.

### Updating a Template

- User has `event.templates.manage`; template belongs to an event in the active workspace.
- Content remains a valid `TemplateDocument` for the type; required system/hybrid blocks remain present; locked actions remain server-managed.
- Variables remain valid for the type and context.
- **Type cannot be changed.**
- Activity recorded for important changes.

### Selecting a Template

When a guestlist or order selects a template, the selector verifies event ownership and **type compatibility**: a guestlist's briefing assignment references a same-event `briefing_page` template; an order's portal template references a same-event `order_page` template; an order's email template references a same-event `order_email` template.

### Rendering and Preview

Rendering and preview are owned by the consuming surfaces and specified in [docs/domains/template-rendering.md](template-rendering.md). In summary: load the template, validate required blocks, resolve variables from the allowed context only, evaluate visibility rules, resolve media `file_id` references to derived URLs, inject hybrid action URLs server-side, and emit typed output for the surface (page/email/portal). **Preview** renders the **real result** for a selected attendee (briefing/attendee email) or partner order (order page/email, once order rendering exists) through the same render path.

## Validation Rules (summary)

Detailed block/error-state rules are in [docs/domains/template-blocks.md](template-blocks.md). Summary:

- `name`: required, trimmed, 1–120 chars, case-folded unique per `(event_id, type)`.
- `type`: one of the four; required on create; **immutable** afterwards.
- `subject` (email types): required, non-empty; may contain allowed variables for the context.
- `content`: a strict `TemplateDocument` valid for the type — allowed blocks/variables/conditions only, safe hrefs, size/depth caps, **required system/hybrid blocks present**, hybrid action URLs not user-edited, embedded `template_media` references valid.
- `style_configuration`: optional typed config; unknown keys rejected; defaulted when absent.
- `description`: optional, ≤ 500 chars.

## Security Rules

- Never expose templates outside their event.
- Never allow a guestlist or order selector to reference a template from another event or of the wrong type.
- Never render variables outside the allowed context for the type.
- Never render unvalidated/unsafe content.
- Never allow a user to edit a locked hybrid action URL; action URLs are server-managed.
- Never treat templates as access control.
- Never let content reference template media from another workspace/event, or non-`template_media` files.
- Never store raw permanent file URLs inside content; store `file_id` references and derive URLs at render time.
- Template changes are auditable.

## Activity Log

- `template.created`, `template.updated`, `template.archived`, `template.restored`
- `template.media_added`, `template.media_removed` (when the content diff adds/removes a `template_media` `file_id`)

Activity includes actor, workspace, event, template, action type, timestamp, and bounded metadata. Free-text (`name`, `description`, `subject`) and `content` JSON are recorded as `{ field: { changed: true } }`, never raw. Media activity records `file_id`s only — never URLs or storage keys (the activity metadata denylist enforces this). `template.deleted` (administrative) and `template.duplicated` (template-level) remain future.

## Built vs. New vs. Future-seam

To keep this doc honest about the current codebase:

- **Built:** the `templates` table + `template_type`/`template_status` enums; strict `TemplateDocument` + typed `TemplateStyleConfiguration`; the dashboard editor (now rebuilt as the typed block-card editor — see New below; the legacy whole-document Tiptap canvas + adapters are removed); per-type variable/condition/block catalogs (`allowedTemplateTypes`); dynamic/data-driven block placeholders; `template_media`; the `event.templates.manage` permission; template activity; the briefing render pipeline with variable resolution and conditional evaluation ([0037](../specs/0037-external-briefing-page.md)); template assignment + resolver ([0038](../specs/0038-template-assignment-and-guestlist-segment-matching.md)).
- **New (formalization — [0031](../specs/0031-event-templates-foundation.md)):** the unified **template definition** registry; the **block category** taxonomy (system/editable/hybrid); the **`BlockCapabilities`** matrix; **required + default blocks** per type and **required-block validation**; **hybrid locked-action** block semantics + required action blocks; the email **`subject`** field; **type-locked-at-creation**; **preview-as-attendee** through the production render path; the first-class **`section`** editable-unit block (title/showTitle/visibility) and **`event_header`** system block; **section-level visibility** with a `show`/`hide` mode; the **`normalizeTemplateDocument`** flat→section migration; the **typed block-card dashboard editor** (Tiptap confined to rich-text section bodies, no global toolbar; mobile bottom sheets + header/action/save chrome; the attendee-email subject edited in the canvas). The **legacy whole-document Tiptap editor is removed** and `TemplateEditorForm` now renders the block-card editor.
- **Future-seam (depends on Orders 0032/0033 + an email send path):** `order_page` worksheet rendering and its system blocks; `order_email` and `attendee_email` render + **send**; `order.*` variables exercised end-to-end; **preview-as-partner-order**.

## Open Questions

- Attendee-email send pipeline: how/when a user-authored `attendee_email` is rendered and sent (no attendee/partner email send path exists yet).
- Order surfaces: `order_page`/`order_email` rendering depends on Orders ([0032](../specs/0032-partner-orders-and-internal-review.md))/([0033](../specs/0033-external-order-portal.md)); `order.*` variables stay a forward-seam until then.
- Naming: reconcile the existing render-classification `BlockCapability` (static/container/dynamic_placeholder/future) with the new action-affordance `BlockCapabilities` struct so the two are not confused.
- Future: template versioning; cross-event cloning; configurable order-worksheet steps; whether payment-specific order flows are ever introduced (currently out of scope).
