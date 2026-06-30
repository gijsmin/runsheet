# Domain: Template Blocks

Specifies the block model for the typed template system: the block categories, the block capability matrix, the required and default system blocks per template type, hybrid (locked-action) block behavior, and block-level validation and error states. The template hub is [docs/domains/templates.md](templates.md); rendering and visibility evaluation are in [docs/domains/template-rendering.md](template-rendering.md). The implementation slice is [0031](../specs/0031-event-templates-foundation.md).

## Purpose

A template's content is a strict, versioned `TemplateDocument` — a typed tree of **blocks**. Blocks are not free-form CMS widgets: each block has a typed `kind`, belongs to a **category** that defines its product role, and carries **capabilities** that define what a user may do with it in a template of a given type. The category + capability model is what makes the editor a *controlled operational template editor* rather than a generic page builder.

## The `TemplateDocument`

- `{ type: "doc", version: <n>, content: BlockNode[] }`.
- `BlockNode` is a discriminated union by `kind`. Current kinds:
  - **Section (editable unit):** `section` — a titled, individually-visible container that holds a run of editable content blocks (the unit the block-card editor shows as a card). See "Section blocks" below.
  - **Text/structure:** `paragraph`, `heading`, `bulletList`, `orderedList`, `listItem`, `callout`.
  - **Media/links:** `image`, `file_download`, `map_link`, `link_block`, `divider`.
  - **Action:** `button` (variants `button` / `email_button` / `order_button`).
  - **Data-driven (dynamic / system):** `event_header`, `attendee_details`, `order_summary`, `order_items_table`, `order_deadline`, `partner_instructions`, `deadline_notice`. (Briefing keeps only `event_header` + `attendee_details`; the former `attendee_table`, `credential_summary`, and `confirmation_details` blocks were removed.)
  - **Container (legacy):** `conditional_content` (a visibility-rule wrapper around child blocks). Retained for compatibility; **no longer inserted by the editor** — visibility is now a property of the `section`. The normalizer folds a top-level `conditional_content` into a `section`'s visibility.
- Inline nodes: `text` (marks: bold, italic, underline, link) and `variable` (`{scope,key}` reference).

## Section blocks (the editable unit)

The block-card editor presents each top-level editable card as a `section`. A `section` is a first-class container block — the persisted home for a card's title, its on-page title visibility, its body, and its audience visibility.

- `{ type: "section", attrs: { title?: string, showTitle: boolean, visibility?: SectionVisibility }, content: BlockNode[] }`.
- **`title`** — the section's title; **retained even when not shown on the page** (so the editor always has a card label).
- **`showTitle`** — whether the title renders on the output page ("Show section title on page").
- **`visibility`** — optional audience rule (omitted ⇒ "Everyone"). See "Section visibility" below.
- **`content`** — the section body: editable content blocks only. A section's content **excludes** `section` (no nesting), system blocks, hybrid action blocks, and future/disabled kinds.
- **Placement** — `section` is **top-level only** and allowed in `briefing_page` and `attendee_email`. System/hybrid/standalone-editable blocks (e.g. `event_header`, `attendee_details`, `email_button`, `divider`, `image`) sit at top level **alongside** sections, not inside them.
- **Category/capabilities** — `section` is `editable`: removable, movable, duplicateable, contentEditable, titleEditable, visibilityEditable (page surfaces); `actionEditable: false`.

### Section visibility

A section carries its audience rule directly (replacing the standalone `conditional_content` wrapper in the UI):

- `{ version: 1, mode: "show" | "hide", logic: "all" | "any", conditions: Condition[] }`.
- **`mode`** — `"show"` (default) shows the section to attendees the rule matches; **`"hide"`** ("Hide if these match") inverts the result — the section is hidden from attendees the rule matches and shown to everyone else.
- `logic` + `conditions` reuse the existing condition grammar (sources/fields/operators/values), validated against the type's allowed visibility rules.
- An omitted `visibility` (or empty `conditions`) ⇒ shown to everyone.
- `conditional_content` gains the same optional `mode` (default `"show"`) so retained documents stay valid.

### `event_header` (briefing system block)

`event_header` is a first-class **system** block (briefing_page only): event identity shown at the top of every briefing (the "Managed by Runsheet" event-header card). It is a render-time/dynamic block (the editor shows a placeholder; the renderer resolves event identity) and is an **enforced required block** for `briefing_page`.

### Normalizer

`normalizeTemplateDocument(doc, type)` is a pure, idempotent function in `@runsheet/validation` that maps older flat documents to the section-shaped model so the new editor accepts both (the render path is dual-shape and resolves either shape directly, so it does not call the normalizer):

- wrap runs of loose top-level editable blocks into `section`s (splitting on top-level headings ⇒ the heading text seeds `title`, `showTitle: true`);
- map a top-level `conditional_content` into a `section` with the matching `visibility`;
- ensure a `briefing_page` document includes `event_header`;
- never persist editor-local ids; return a strict `TemplateDocument`.

Blocks are validated per template type on every save (allowed-kind, allowed-variable, allowed-condition, safe-href, size/depth caps, and required-block presence). Persisted blocks store **structure and references only** — never resolved values, URLs, or rendered HTML.

> **Naming note.** The current block registry already has a field named `capability` with values `static | container | dynamic_placeholder | future`. That is a **render classification** (how the editor and renderer treat the node), and is distinct from the **`BlockCapabilities`** affordance struct defined below (what a user may do with the block). The formalization keeps both but must not conflate them; consider renaming the classification (e.g. `renderClass`) to avoid confusion.

## Block Categories

Every block resolves to exactly one category. The category is a function of `kind` **and** template type (the same `button` kind is a hybrid action block in an email but a plain content button is not used on briefing pages, etc.). The template definition assigns categories per type.

### System blocks

Required, data-driven blocks owned by the platform. They render live event/attendee/order data and encode operational behavior.

- Usually **cannot be removed** (`removable: false`).
- May be **movable** and/or **style-editable** depending on the type.
- Their data and behavior are **not** user-editable; the user does not hand-edit the values they show.
- Examples: briefing **event header**, briefing **general information**, attendee **details**, **assigned items**/accreditation, partner **order header**, **attendee management**, **item assignment**, order **status summary**.

### Editable content blocks

Fully user-owned content. The user adds, edits, reorders, duplicates, and deletes them, and — on page surfaces — may attach visibility rules.

- `removable`, `movable`, `duplicateable`, `contentEditable` are typically `true`.
- `titleEditable` is `true` where the type `supportsSectionTitles`.
- `visibilityEditable` is `true` on page surfaces (briefing) and restricted/false elsewhere.
- Examples: rich-text section (paragraph/heading/list/callout), image, divider, file download, map/link block, and named informational sections (travel & access, parking, guest-list info, social safety, sustainability, contact/help).

### Hybrid blocks

Locked behavior, editable presentation. The system action is fixed and server-managed; the presentation may be editable.

- `removable: false` when the block is a **required action** for its type (see required blocks below); the system action cannot be broken.
- `actionEditable: false` **always** — the action URL/behavior is server-managed and never user-editable.
- `contentEditable`/`titleEditable` (label), `styleEditable`, and `movable` may be `true` per the definition.
- Examples: attendee email **confirmation/action button**, order email **open-worksheet button**, order page **submit changes/request action**. (Also: the title/heading of a system block — e.g. an "Order summary" heading — may be a hybrid presentation element with an editable label but a fixed associated system block.)

## Block Capabilities

`BlockCapabilities` is a per-block, per-type struct of booleans. The editor uses it to enable/disable affordances; the validator uses it to reject illegal edits server-side (the UI preventing an action is **not** sufficient — see Validation).

| Capability | Meaning |
|---|---|
| `removable` | The block may be deleted from the document. |
| `movable` | The block may be reordered. |
| `duplicateable` | The block may be duplicated in place. |
| `contentEditable` | The block's content (rich text / inner content) may be edited. |
| `titleEditable` | The block's title/label may be edited (only where the type supports titles/labels). |
| `styleEditable` | The block's presentation (styling, alignment) may be edited. |
| `visibilityEditable` | A visibility rule may be attached to the block (page surfaces only, by definition). |
| `actionEditable` | The block's action target/URL may be edited. **Always `false` for system/hybrid action blocks** — actions are server-managed. |

### Capability matrix by category (defaults)

These are the category defaults; the **template definition may tighten them per type** (e.g. a required system block that is fixed-position sets `movable: false`).

| Capability | System | Editable | Hybrid (required action) |
|---|---|---|---|
| `removable` | ✗ | ✓ | ✗ |
| `movable` | per type | ✓ | per type |
| `duplicateable` | ✗ | ✓ | ✗ |
| `contentEditable` | ✗ (data-driven) | ✓ | label only (per type) |
| `titleEditable` | per type | per type (if `supportsSectionTitles`) | per type (label) |
| `styleEditable` | per type | ✓ | per type |
| `visibilityEditable` | ✗ | ✓ (page surfaces) | ✗ |
| `actionEditable` | ✗ | n/a | ✗ (always) |

## Required and Default System Blocks per Type

`requiredBlocks` are validated server-side: the document **must** contain them, and they cannot be removed or have their actions edited. `defaultBlocks` seed a new template of the type. Some required blocks are the **target operational model**; where the implementing block kinds are not built yet this is called out as a future-seam (see "Built vs. new vs. future-seam").

### `briefing_page` (page / attendee)

Required system blocks (both enforced):

- **Event header** (`event_header`) — event identity, shown at the top of every briefing.
- **General information** (`attendee_details`) — live attendee/event data: attendee name, partner name, assigned items/accreditation, date.

Editable sections: `section` blocks with **titles** (and a per-section show-title toggle), reordering, and **section-level visibility** — guest-list information, travel & access, parking, social safety, sustainability, contact/help. Standalone editable blocks (images, dividers) may sit between sections at top level.

Capabilities: required system blocks `removable: false`; `movable`/`styleEditable` allowed per definition. Editable sections fully capable incl. `visibilityEditable: true`.

### `attendee_email` (email / attendee)

Required hybrid block: **an attendee action block** — confirmation button, briefing button, ticket/download button, or another attendee action per the definition.

- `removable: false`, `actionEditable: false` (URL server-managed).
- `movable`, `styleEditable`, `titleEditable` (label) allowed when the definition permits.

Editable content: rich text above and below the required action block. `supportsSectionTitles` per definition. Visibility rules are limited/off by default for email.

Subject: required (`hasSubject: true`).

### `order_page` (external worksheet / partner order)

Required system blocks (worksheet behavior; system-managed, not removable):

- **Partner order header** — partner/order/event context.
- **Order instructions / status block** — organizer instructions + current approval/request status.
- **Attendee management block** — view/add/edit attendees within order rules.
- **Item assignment block** — assign/request items within allocation.
- **Date / day assignment block** — where date-specific items apply.
- **Additional attendee request block** — when enabled by the order.
- **Additional item request block** — when enabled by the order.
- **Submit changes / request action block** — hybrid action; submit the worksheet (action server-managed).

Editable content: organizer **surrounding explanatory copy** and configurable instructions only. Partner-facing operational data (allocations, statuses, counts) is live/system data and is **not** manually editable in template content. No payment/checkout/invoice blocks.

> Future-seam: these worksheet system blocks and their rendering depend on Orders ([0032](../specs/0032-partner-orders-and-internal-review.md)) and the External Order Portal ([0033](../specs/0033-external-order-portal.md)). In MVP the order portal runs a **fixed step set** (Welcome, Attendees, Items, Submit); the `order_page` template governs presentation/copy around it, not the step mechanics. The current registry has `order_summary`, `order_items_table`, `order_deadline`, `partner_instructions`, `deadline_notice` as forward-seam dynamic placeholders to be reconciled into this worksheet model.

### `order_email` (email / partner order)

Required system / hybrid blocks (as applicable):

- **Open order worksheet button** — hybrid action; worksheet URL **locked and server-managed**.
- **Order status summary** — current order/approval status.
- **Request status summary** — status of submitted/requested attendees and items.
- **Deadline / reminder block** — where applicable.

Editable content: surrounding copy and allowed presentation. Subject: required (`hasSubject: true`). No payment-request framing.

## Hybrid Action Block Behavior

Hybrid action blocks (attendee email action button, order email open-worksheet button, order page submit action) follow one rule set:

- The **action and its URL are server-managed** and injected at render time (see [docs/domains/template-rendering.md](template-rendering.md)). `actionEditable` is always `false`; the stored block carries no editable href for the system action.
- The **label** may be edited where `titleEditable`/`contentEditable` (label) is true.
- **Styling, alignment, position** may be edited where `styleEditable`/`movable` is true.
- The block **cannot be removed** when it is the type's required action (`removable: false`). The user can add rich text before and after it.
- Required action blocks must be present exactly as the definition requires; the renderer refuses to produce output for a document missing a required action (see Validation + rendering).

This is distinct from a plain editable link/button in body copy, where the user owns the href. Plain links use the safe-URL rules (no dangerous protocols); hybrid system actions ignore any user href entirely and use the server-managed target.

## Validation Rules and Error States

Validation runs in `@runsheet/validation` (`validateTemplateContent(content, type)`), server-side, on every create/update, and again before rendering. **UI affordances are convenience only; the backend is authoritative.**

Current checks (built): document shape (Zod); allowed block kinds per type; allowed variable scopes/keys per type; allowed condition sources/fields/operators per type; safe hrefs (no dangerous schemes); size cap (max nodes) and depth cap; `conditional_content` cannot nest and must have ≥1 child; button `variableHref` validity; embedded `template_media` references valid (kind/event/workspace).

New checks (formalization — [0031](../specs/0031-event-templates-foundation.md)):

- **Required-block presence** — every `requiredBlock` for the type is present; missing → reject with a precise error (which block, which type). For `briefing_page` this includes `event_header` and `attendee_details`.
- **Section structure** — `section` is top-level only and never nested; a section's `content` rejects `section`, system, hybrid, and future kinds; `section.attrs.visibility` (when present) validates against the type's allowed visibility rules including the `mode` (`show`/`hide`). `section` is allowed only in `briefing_page`/`attendee_email`.
- **Capability enforcement** — reject edits that violate a block's capabilities for the type: removing a `removable: false` block; reordering a `movable: false` block; editing the content/title of a non-editable block; attaching a visibility rule where `visibilityEditable: false`; **editing a locked action URL** (`actionEditable: false`).
- **Hybrid action integrity** — required action blocks present and their action targets not user-supplied; label/style edits within capability only.
- **Subject** (email types) — non-empty; only allowed variables.

Error states (surface in the editor and as API errors):

- `MISSING_REQUIRED_BLOCK` — a required system/hybrid block is absent.
- `BLOCK_NOT_ALLOWED_FOR_TYPE` — a block kind not allowed for the type.
- `CAPABILITY_VIOLATION` — an edit not permitted by the block's capabilities (remove/move/edit/visibility/action).
- `INVALID_VARIABLE` / `INVALID_CONDITION` — off-catalog variable or condition for the type.
- `UNSAFE_HREF` — disallowed URL scheme on an editable link.
- `INVALID_MEDIA_REFERENCE` — `template_media` reference of the wrong kind/event/workspace.
- `MISSING_SUBJECT` — email type without a subject.
- `DOCUMENT_TOO_LARGE` / `DOCUMENT_TOO_DEEP` — size/depth caps exceeded.

At render time, a document failing required-block or capability validation does not render to attendees/partners: briefing rendering returns an unavailable/not-published state rather than partial output (see [docs/domains/template-rendering.md](template-rendering.md)).

## Built vs. New vs. Future-seam

- **Built:** the typed `BlockNode` union and per-type allow-lists (`block-registry.ts`, `block-configs.ts`, `template-type-sets.ts`); the render-classification `capability`; structural/allow-list/safe-href/size validation; `conditional_content` authoring; dynamic-block placeholders; `template_media` reference validation; the briefing data-driven blocks (`event_header`, `attendee_details`) which render today ([0037](../specs/0037-external-briefing-page.md)). The earlier `attendee_table` / `credential_summary` / `confirmation_details` blocks were removed (and `assigned_items` was never built as a block — only the `assignedItems` condition/variable and the database item-assignment feature exist).
- **New (formalization):** the **category** taxonomy (system/editable/hybrid) attached per type; the **`BlockCapabilities`** struct + matrix; **required + default blocks** per type; **required-block + capability validation**; **hybrid locked-action** semantics and required action blocks; the first-class **`section`** editable-unit block (`title`/`showTitle`/`visibility`); **section-level visibility** with a `show`/`hide` `mode`; the `briefing_page` **`event_header`** and **`attendee_details`** ("general information") system blocks as first-class enforced required blocks; the **`normalizeTemplateDocument`** flat→section migration. `conditional_content` is retained in the schema but no longer inserted by the editor.
- **Future-seam (depends on Orders 0032/0033):** the `order_page` worksheet system blocks (partner order header, attendee management, item assignment, date assignment, request blocks, submit action) and the `order_email` system blocks (open-worksheet button, status/request summaries, deadline) — reconciled from the existing `order_*`/`partner_*`/`deadline_*` placeholders — plus their rendering.
