# Event Templates — Design Proposal

> **Superseded (2026-06-28).** This is a historical greenfield-era proposal (foundation-only: "stores Tiptap JSON, does not render/preview/resolve variables/conditions"). The shipped model is different and authoritative: the persisted source of truth is the strict, versioned **`TemplateDocument`** (Tiptap is the editor runtime/adapter only), and rendering, variable resolution, conditional evaluation, and preview are **built**. See [docs/domains/templates.md](../../../domains/templates.md), [docs/domains/template-rendering.md](../../../domains/template-rendering.md), and [docs/specs/0031](../../../specs/0031-event-templates-foundation.md). Read the prose below as a visual/UX reference only.

Companion spec for **`Settings - Templates v1.html`** (interactive prototype). Use the state switcher in the topbar to walk every state described below. This module is **foundation-only**: it stores template data + Tiptap JSON. It does **not** render templates, resolve variables, preview, or implement conditional content.

The visual language, tokens, components and master/detail behavior are inherited verbatim from `Settings - Guestlists v4.html`. Nothing here is a redesign — it's a native event-settings module.

---

## 1. UI design summary

A two-column, edited-in-place master/detail surface inside the event Settings shell, breadcrumb **Settings › Templates**.

- **Left** — low-volume templates list (no data-grid): name, type label, status badge, short description, updated timestamp; search + status segment (Active / Archived / All) + a type filter.
- **Right** — detail editor with two tabs: **Details** (name, type, status, description, optional `styleConfiguration`) and **Content** (a clean Tiptap document editor). Reserved `/new` id drives Create mode.
- A footer carries the primary mutation (`Create template` / `Save changes`) and the archive/restore affordance. No hard delete anywhere.

---

## 2. Component tree & file structure

```
apps/dashboard/src/modules/templates/
├─ api/
│  ├─ use-templates.ts                 # list query (status + type filters), event-scoped
│  ├─ use-template.ts                  # single template by id
│  ├─ use-create-template.ts
│  ├─ use-update-template.ts
│  ├─ use-archive-template.ts          # archive + restore (status mutation)
│  └─ use-template-media-upload.ts     # thin wrapper over files/use-file-upload (kind: template_media)
├─ components/
│  ├─ templates-view.tsx               # route container; owns selection + dirty + discard dialog
│  ├─ template-list-panel.tsx          # left card (states live here, guestlist-list-panel pattern)
│  │  ├─ template-list-row.tsx
│  │  ├─ template-list-toolbar.tsx     # search + status segment + type filter
│  │  └─ template-list-states.tsx      # loading / empty / filtered-empty / error / access-limited
│  ├─ template-detail.tsx              # right card switch: empty | create | edit | not-found
│  │  ├─ template-detail-header.tsx    # dot + name + status + type badge + ref badge + actions menu
│  │  ├─ template-details-tab.tsx      # name, type, status, description, styleConfiguration
│  │  ├─ template-content-tab.tsx      # editor host
│  │  └─ template-detail-footer.tsx    # dirty helper + cancel + primary + archive/restore
│  ├─ editor/
│  │  ├─ template-editor.tsx           # Tiptap instance + extensions config
│  │  ├─ editor-toolbar.tsx            # block select, B/I/U, lists, link, media, undo/redo
│  │  ├─ link-popover.tsx
│  │  └─ template-media-node.tsx       # NodeView: placeholder + uploading + error states
│  └─ guestlist/
│     └─ briefing-template-select.tsx  # mounted inside the existing guestlist detail editor
├─ helpers/
│  ├─ template-type.ts                 # type → label/color/i18n key
│  ├─ empty-doc.ts                     # default Tiptap doc factory
│  └─ style-config.ts                  # parse/validate styleConfiguration is a JSON object
└─ types.ts                            # Template, TemplateType, TemplateStatus (no `any`)
```

Conventions: typed props, narrow helpers only where reused/readability, no service/facade layer — hooks call GraphQL documents under `apps/dashboard/src/graphql/` directly, mirroring guestlists/items.

---

## 3. Route structure

```
routes/_app/$workspaceSlug/events/$eventSlug/settings/templates/
└─ {-$templateId}/{-$tab}.tsx           # optional templateId + optional tab
```

- Replaces the placeholder at `.../events/$eventSlug/templates/index.tsx` (re-exported / redirected into the settings path).
- Event UUID comes from the existing event-shell route context (spec 0024) — not re-fetched.
- `{-$templateId}`: absent → **empty**; `new` → **create**; valid id → **edit**; unknown id → **not-found**.
- `{-$tab}`: `details` (default) | `content`.

| URL | Mode |
|---|---|
| `…/templates` | empty |
| `…/templates/new` | create |
| `…/templates/new/content` | create, content tab |
| `…/templates/tpl_3kf9` | edit, details tab |
| `…/templates/tpl_3kf9/content` | edit, content tab |
| `…/templates/tpl_zzzz` | not-found |

---

## 4. State model (list / detail)

**List**: `loading → (data | error)`; data → `populated | empty | filtered-empty`. Filters: `status ∈ {active, archived, all}`, `type ∈ {all, briefing_page, order_portal, order_email}`, `search`.

**Detail** is a discriminated union driven by `templateId`:

```ts
type DetailState =
  | { mode: 'empty' }
  | { mode: 'create'; draft: TemplateDraft }
  | { mode: 'edit'; template: Template; draft: TemplateDraft }
  | { mode: 'not-found' };
```

`draft` holds the working copy (fields + Tiptap doc). `isDirty = !deepEqual(draft, baseline)`. Selection changes, create-cancel, and route exit all funnel through a **discard guard** when `isDirty`.

---

## 5. Permission & read-only matrix

Reads require **`event.view`**. Mutations (create/edit/archive/restore/media upload) require **`event.templates.manage`**.

| Condition | List | Detail fields & editor | Create / Save / Archive / Restore | Media upload | Surface |
|---|---|---|---|---|---|
| `event.view` + `event.templates.manage` | view | editable | enabled | enabled | normal |
| `event.view`, **no** manage | view | read-only | hidden / disabled | disabled | info banner: *“You can view templates, but you do not have permission to manage them.”* |
| **no** `event.view` | hidden | hidden | hidden | hidden | **access-limited** state (lock illustration) — never an empty state |
| Event archived | view | read-only | disabled | disabled | warn banner: *“This event is archived. Templates are read-only.”* |
| Template archived (perms OK) | view | read-only | **Restore** enabled (normal mutation) | disabled | warn inline-notice + Restore |

States `16 · View-only`, `17 · Access limited`, `18 · Archived event`, `14 · Archived template` in the prototype.

---

## 6. Tiptap editor design

- **Document feel**, not a code editor. Sticky toolbar over a scrollable doc; helper foot reiterating the storage contract.
- **Toolbar**: block-style select (Paragraph / H1 / H2 / H3) · **Bold** · *Italic* · _Underline_ (only if already in the project) · bullet list · ordered list · link · media · undo/redo.
- **Extensions**: Document, Paragraph, Text, Heading (1–3), Bold, Italic, Underline, BulletList, OrderedList, ListItem, Link, History, and a custom `templateMedia` node. Nothing advanced — no tables, no code blocks, no mentions/variables.
- **Content model**: Tiptap JSON is the **source of truth**. Rendered HTML is never edited or round-tripped back into stored content. Empty doc on create = `{ type: 'doc', content: [{ type: 'paragraph' }] }`.
- **Validation**: content required and structurally valid doc before save (state `15`).
- **Media node behavior**: stores **only** `file_id` as a node attr — no URLs, no storage keys. Because URL resolution is deferred to future rendering specs, the node renders a **neutral placeholder** (striped canvas + “Template media” + filename + `file_id`), never a resolved image. States: resolved placeholder, uploading (progress + cancel), error (retry + remove).

---

## 7. Template media upload UX

- Uses the existing `apps/dashboard/src/modules/files/api/use-file-upload.ts` with **`kind: template_media`**, scoped to the **same workspace + event** as the template. No new pipeline.
- Flow: toolbar **media** → file picked → media node inserted in **uploading** state (determinate progress, cancel) → on success the node stores the returned `file_id` and shows the placeholder → on failure shows **error** with **Retry** / **Remove**.
- Removing a node drops the embed (`template.media_removed`); adding one emits `template.media_added`.
- Upload disabled wherever manage permission is absent or the event/template is read-only.

---

## 8. Guestlist briefing template selector

- A single field added to the **existing guestlist detail editor** (state `19`).
- Options: **only active `briefing_page` templates from the same event**. `order_portal` / `order_email` and cross-event templates never appear.
- Writes `briefingTemplateId`; explicit **Clear** sets it to `null`.
- **Empty state** (state `20`): *“No briefing templates yet”* with a *New briefing template* action — shown only if the user has `event.templates.manage`.
- Selection errors render inline in the guestlist detail form.

---

## 9. Empty / loading / error / access-limited states

| # | State | Where |
|---|---|---|
| 05 | Empty — nothing selected | detail |
| 06 | Not found | detail |
| 09 | No templates yet | list |
| 10 | No results (filtered) | list |
| 11 | Loading skeleton | list + detail |
| 12 | Failed to load (Retry) | list + detail |
| 17 | Access limited (no `event.view`) | full page |

List states follow the manual **guestlist-list-panel** pattern (no heavy grid).

---

## 10. Mutation flows

- **Create** — validate (name, type, content, optional styleConfiguration object) → `createTemplate` → on success route to `…/templates/{newId}`, clear dirty, toast **“Template created”** (`template.created`). On duplicate `(event, type, name)` → field-level name error.
- **Update** — `updateTemplate` with changed fields + serialized Tiptap JSON → toast **“Template updated”** (`template.updated`). Same duplicate handling.
- **Archive** — `archiveTemplate` (status → archived) → row + header reflect archived, editor becomes read-only with Restore → toast **“Template archived”** (`template.archived`).
- **Restore** — `restoreTemplate` (status → active) → toast **“Template restored”** (`template.restored`).
- Media add/remove update the draft doc and emit `template.media_added` / `template.media_removed` on save.
- Toasts use the activity vocabulary; **never** show raw content JSON diffs.

---

## 11. Copy / i18n keys

All user-facing text via i18n keys (no hardcoded production copy in components):

```
templates.title                         "Templates"
templates.subtitle                      "Reusable content for briefing pages, order portals, and order emails."
templates.new                           "New template"
templates.list.helper                   "{active} active · {archived} archived"
templates.filter.status.active/archived/all
templates.filter.type.all/briefing_page/order_portal/order_email
templates.type.briefing_page            "Briefing page"
templates.type.order_portal             "Order portal"
templates.type.order_email              "Order email"
templates.status.active/archived
templates.field.name.label/help         "Name" / "Required. Unique within this event and type."
templates.field.type.label/help/locked  "Type" / … / "Type can’t be changed because this template is already used by a guestlist."
templates.field.description.label/help
templates.field.style.label/help        "styleConfiguration" / "Optional. Must be a JSON object."
templates.field.status.help             "Status changes through archive / restore — there is no hard delete."
templates.editor.foot                   "Media embeds reference a file_id only — no URLs are saved."
templates.media.uploading/error/retry/remove/cancel/added/removed
templates.action.create/save/cancel/archive/restore
templates.detail.empty.title/desc
templates.detail.notFound.title/desc
templates.detail.error.title/desc
templates.list.empty.title/desc
templates.list.filteredEmpty.title/desc
templates.list.error.title/desc
templates.access.limited.title/desc      "You don’t have access to this event"
templates.readonly.banner                "You can view templates, but you do not have permission to manage them."
templates.event.archived.banner          "This event is archived. Templates are read-only."
templates.template.archived.notice
templates.discard.title/body/keep/discard
templates.toast.created/updated/archived/restored
templates.validation.name.required/tooLong/duplicate
templates.validation.description.tooLong
templates.validation.style.notObject
templates.validation.content.required
guestlists.briefingTemplate.label/help/clear/empty.title/empty.cta/error
```

---

## 12. Implementation checklist

- [ ] `types.ts` — `Template`, `TemplateType`, `TemplateStatus`, `TemplateDraft` (no `any`)
- [ ] GraphQL docs: list/get/create/update/archive/restore under `graphql/`
- [ ] API hooks under `modules/templates/api/`
- [ ] Route `settings/templates/{-$templateId}/{-$tab}.tsx`; redirect old `templates/index.tsx`
- [ ] `templates-view.tsx` — selection, dirty tracking, discard guard (mirror `guestlists-view.tsx`)
- [ ] List panel + row + toolbar + states (guestlist-list-panel pattern)
- [ ] Detail: empty / create / edit / not-found
- [ ] Details tab: name (1–120), type, status display, description (≤500), styleConfiguration (JSON object)
- [ ] Type select disabled + helper when `referenced`
- [ ] Tiptap editor + toolbar + link popover + empty-doc factory
- [ ] `templateMedia` NodeView (placeholder / uploading / error), wired to `use-file-upload` with `kind: template_media`
- [ ] Footer mutations + archive/restore; success toasts with activity vocabulary
- [ ] Permission gating (`event.view`, `event.templates.manage`) + archived-event read-only
- [ ] Field-level validation incl. duplicate-name collision from API
- [ ] `briefing-template-select.tsx` into guestlist detail; writes `briefingTemplateId`; active briefing-only; clearable; empty CTA
- [ ] i18n keys; no hardcoded copy

---

## 13. Explicitly NOT in this spec

- Runtime template rendering · template preview · variable resolution · merge-field insertion · conditional content blocks
- Template duplication · versioning · cross-event cloning · workspace-reusable templates
- Order-side template selection on orders · hard delete · new activity feed · resolved-media preview / stored URLs · new upload pipeline
