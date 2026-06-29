# Template Editor — Implementation Plan (phased)

Status: **rewritten 2026-06-28** to reflect the typed block-based template editor. This plan **supersedes** the 2026-06-22 "greenfield, edit-only, render preview removed, renders nothing" plan: the data model, the dashboard editor, briefing rendering, conditional evaluation, and template assignment are **built**. This is a **formalization + gap-filling + reconciliation** plan, not a greenfield build.

> **Implementation status (2026-06-28).** Built (merged): domain formalization (Phase 1); `subject` column + type-immutability + definition-aware create/update validation + default documents (Phase 2 persistence/validation); the shared `renderTemplate` foundation + briefing **preview-as-attendee**, plus **`attendee_email`** rendering, preview, and **render-to-email + send** through the existing email outbox (`sendAttendeeTemplateEmail` mutation + dashboard "Send email" action) (Phase 3); editor alignment + block-affordance hardening + a scoped "Shown to" visibility summary (Phase 4); and partner-worksheet labels/copy (Phase 5 groundwork). **Built (branch `feature/block-editor`):** the **typed block-card editor + `section` model** (Phase 8) — `section`/`event_header` blocks, section-level visibility with a **show/hide mode**, per-section show-title toggle, `normalizeTemplateDocument`, the attendee-email **subject moved into the editor canvas** (still stored on `templates.subject`), **mobile bottom sheets + header/action/save chrome**, and the React block-card editor that confines Tiptap to rich-text section bodies (no global toolbar). The **legacy whole-document Tiptap editor is removed** (global toolbar, ProseMirror drag handle, node-views, whole-document adapters, bubble menus) — `TemplateEditorForm` now renders the block-card editor. This promoted visibility hide-mode + section titles out of the earlier deferred list. **Still deferred:** required-block backfill (not needed for current data — see spec Open Questions); `order_page`/`order_email` rendering & send and the full order-type editor (await Orders [0032](../specs/0032-partner-orders-and-internal-review.md)/[0033](../specs/0033-external-order-portal.md)).

- Canonical spec: [`docs/specs/0031-event-templates-foundation.md`](../specs/0031-event-templates-foundation.md)
- Domain model: [`docs/domains/templates.md`](../domains/templates.md), [`docs/domains/template-blocks.md`](../domains/template-blocks.md), [`docs/domains/template-rendering.md`](../domains/template-rendering.md)
- Task directory: [`docs/tasks/0031-event-templates/`](0031-event-templates/README.md)
- Validation record: [`docs/specs/validation/0031-event-templates-foundation.validation.md`](../specs/validation/0031-event-templates-foundation.validation.md)

## 1. Reframing (what changed)

The earlier plan assumed nothing was built and that templates were "edit-only rich text documents." That is false today. The refactor is **not** "replace Tiptap with blocks" — the code already stores strict, typed `TemplateDocument`s and uses Tiptap only as the editor runtime. The real work is:

1. Formalize **template definitions** (per-type contracts).
2. Formalize **block categories** (system / editable / hybrid).
3. Formalize **block capabilities** (the affordance matrix).
4. Add **required / default block** semantics.
5. Add **required-block validation** (server-side).
6. Add **subject** support for email templates.
7. Add **locked-action hybrid blocks**.
8. Reconcile **preview and rendering** docs/behavior with the built briefing render pipeline (and reintroduce preview).
9. Extend the **editor UX** around these constraints.

It also corrects the **order surfaces**: `order_page` is the partner **order worksheet** (external order portal; partner link e.g. `/o/{token}`, canonical route owned by Orders [0033]), `order_email` is partner-order **workflow** email — neither is payments/checkout/invoice.

## 2. Built vs. new vs. future-seam

| Area | State |
|---|---|
| `templates` table, `template_type`/`template_status` enums, `template_media`, `event.templates.manage`, `template.*` activity | **Built** |
| Strict `TemplateDocument` + typed `TemplateStyleConfiguration`; Zod validation on save | **Built** |
| Dashboard typed block-card editor (`apps/dashboard/src/modules/templates/editor/`) — Tiptap confined to active rich-text `section` bodies; legacy whole-document editor + adapters removed | **Built** |
| Per-type allow-lists (`variable-catalog`, `condition-catalog`, `block-registry`, `template-type-sets`) | **Built** |
| Briefing render pipeline: resolve → validate → variables → **conditional evaluation** → media/style → typed model; external typed renderer | **Built ([0037](../specs/0037-external-briefing-page.md))** |
| Template assignment + precedence resolver | **Built ([0038](../specs/0038-template-assignment-and-guestlist-segment-matching.md))** |
| Template definition registry; block category taxonomy; `BlockCapabilities`; required/default blocks; required-block validation; email `subject`; hybrid locked-action blocks; type-locked-at-creation; preview-as-attendee | **New (this plan)** |
| `order_page` worksheet rendering + system blocks; `attendee_email`/`order_email` render + **send**; `order.*` variables end-to-end; preview-as-partner-order | **Future-seam (Orders [0032](../specs/0032-partner-orders-and-internal-review.md)/[0033](../specs/0033-external-order-portal.md)) + an email send path)** |

## 3. The four template types (closed)

```ts
type TemplateType = "briefing_page" | "attendee_email" | "order_page" | "order_email";
```

| Type | Surface | Context | Subject | Required system/hybrid blocks (target) |
|---|---|---|---|---|
| `briefing_page` | page | attendee | no | event header; general information (attendee name, partner name, assigned items/accreditation, date) |
| `attendee_email` | email | attendee | yes | an attendee action block (confirmation / briefing / ticket-download), locked URL |
| `order_page` | external worksheet/portal | partner order | no | partner order header; instructions/status; attendee management; item assignment; date/day assignment; additional attendee/item request; submit action |
| `order_email` | email | partner order | yes | open-worksheet button (locked URL); order status summary; request status summary; deadline/reminder |

No `invitation_response_page`. No `purpose`/subtype. Type is chosen at creation and immutable.

## 4. Phased plan

### Phase 0 — Discovery (done)

Completed 2026-06-28. Outcome: the built-vs-new-vs-future matrix in §2; the order-as-worksheet correction; the docs reconciliation in this change. No code.

### Phase 1 — Domain model formalization (`packages/validation/src/templates/`)

- Add the **block-category** taxonomy (system / editable / hybrid) per kind and type.
- Add the **`BlockCapabilities`** struct and the per-type capability matrix. Disambiguate from the existing render-classification `capability` (consider renaming the latter `renderClass`).
- Add the **`TemplateDefinition`** registry (surface, context, requiredBlocks, defaultBlocks, allowedBlocks, allowedVariables, allowedVisibilityRules, capabilities, hasSubject, supportsSectionTitles), unifying `variable-catalog.ts`, `condition-catalog.ts`, `block-registry.ts`, `block-configs.ts`, `template-type-sets.ts`.
- Extend `validateTemplateContent` with **required-block presence** and **capability integrity** checks.
- Unit tests. No schema/runtime changes.

### Phase 2 — Persistence & migration (`packages/database`, `apps/api`)

- Add the additive **`subject`** column (nullable; required for email types via validation). Surface on SDL `Template` + `Create/UpdateTemplateInput`; `pnpm codegen`.
- Enforce **type immutability** on update (block type change entirely).
- Seed **default blocks** on create (including required system/hybrid blocks).
- **Required-block backfill** for existing templates (guarded migration for shipped types; enforce-on-edit for not-yet-rendered types — decision in spec OQ). Migrations write-fenced (SQL body authored by the user). No Tiptap→blocks migration (content is already strict).
- Migration + validation tests.

### Phase 3 — Rendering pipeline (`apps/api`)

- Generalize `apps/api/src/modules/briefing/render/*` into a shared **`renderTemplate`** keyed by the template definition; briefing delegates to it.
- **Validate required blocks before render** (missing → unavailable, not partial output).
- Resolve variables by context; **evaluate** visibility; resolve media; **inject server-managed hybrid action URLs**; apply style; emit per-surface output.
- Rendering tests. (Order/email surfaces consume this when they ship.)

### Phase 4 — Editor foundation (`apps/dashboard`)

- Drive editor affordances from `BlockCapabilities` + the template definition: required blocks non-removable; reorder disabled where `movable: false`; hybrid action blocks with editable label/style but **no editable URL**.
- Add the **subject** field for email types; **section titles** where supported.
- Add **PreviewAsDialog** (select a real subject; render via the production path).
- Reuse the existing editor primitives (toolbar, insert menu, variable picker, visibility-rule dialog, properties/style panel); keep the live `--tpl-*` canvas preview as a separate authoring aid.

### Phase 5 — Template-specific behavior

- Compose per-type behavior from the **definition registry** (the editor core is already config-driven) rather than four separate editors: per-type required/default blocks, allowed blocks/variables/visibility, capability matrix, subject, section titles.

### Phase 6 — Integration

- Wire **preview-as-attendee** to the production render path (briefing today; attendee email with its render path).
- **Future-seam:** `attendee_email`/`order_email` render-to-email + **send** (depends on an email send path); `order_page` worksheet rendering and **preview-as-partner-order** (depends on Orders [0032](../specs/0032-partner-orders-and-internal-review.md)/[0033](../specs/0033-external-order-portal.md)). Ensure briefing uses the shared `renderTemplate`.

### Phase 7 — Validation, tests, cleanup

- Tests: definitions, capabilities, required blocks, subject, rendering, preview, migration; editor capability→affordance mapping.
- Remove remaining stale "Tiptap-as-model / edit-only / preview-removed / conditions-never-evaluated" assumptions in code comments/fixtures.
- Reconcile validation records.

### Phase 8 — Typed block-card editor rebuild (`apps/dashboard`) + section model

Replaces the single-Tiptap-document canvas (with a global rich-text toolbar) with a typed block-card editor, and adds the `section` editable-unit block. Content-shape only (no DB migration).

- **Schema (`@runsheet/validation`):** add `section` (container; `attrs: { title?, showTitle, visibility? }`) and `event_header` (briefing system block); add `mode: "show" | "hide"` to section visibility (and `conditional_content` for compatibility); update registry/categories/capabilities/definitions/required-blocks/default-blocks/content-validation; add a pure idempotent `normalizeTemplateDocument(doc, type)` (flat → section; top-level `conditional_content` → `section.visibility`; ensure briefing `event_header`).
- **Render (`apps/api`):** render `section` (`showTitle`-gated title + section-level visibility incl. `hide` mode) and `event_header`; normalize flat documents on render input; reseed demo templates as section-shaped.
- **Editor (`apps/dashboard`):** a React block-card canvas grouped "SYSTEM · REQUIRED" vs "SECTIONS · EDITABLE", a `useBlockDocument` reducer over `BlockNode[]` (editor-local ids stripped on serialize), a selection-driven right panel, dnd-kit reorder, and Tiptap confined to the active rich-text `section` body (no global toolbar; inline floating toolbar only while editing). Briefing + attendee-email surfaces; mobile bottom sheets; order types deferred with partner-worksheet labels. Flip `TemplateEditorForm` to the new editor and delete the legacy Tiptap-canvas runtime (`use-template-editor`, `template-editor`, extensions, adapters, global toolbar, ProseMirror drag handle, old node-views). Reuse condition dialog/catalog, styles panel, preview/send, save bar.

## 5. Recommended order & dependencies

`1 → 2 → 3 → (4, 5 in parallel after 1) → 6 → 7 → 8.` Preview-as-attendee lands early (briefing render exists). Phase 8 (block-card editor + section model) is the current focus. The heavy, dependency-gated items are the **attendee/order email send path** and **order worksheet rendering** (Orders are draft); keep them as clearly marked future-seam phases.

## 6. Scope guardrails (every task)

Backend authorization mandatory; workspace isolation server-side; `ctx.repos.*` + `ctx.db.transaction(async ({ repos }) => …)`. Validate every save against the template definition; **required system/hybrid blocks and locked action URLs enforced server-side** (UI affordances are convenience only). Persist **structure + references only** — no resolved values/URLs/HTML in content. **Four types only**; no `invitation_response_page`; no `purpose`/subtype. **No payment/checkout/invoice/cart** modeling for order surfaces (future/out of scope). Tiptap stays editor-only (no `@runsheet/editor` package; minimal extensions; config-driven core). No hand-editing generated files (`pnpm codegen`/`db:generate`); migrations write-fenced (SQL body authored by the user). i18n keys + design-system tokens only; reuse `@runsheet/ui`; avoid `any`; small typed files; `constants.ts`/`types.ts` where appropriate; no new service/facade/DI layer beyond existing module boundaries.

## 7. Verification

`pnpm codegen && pnpm typecheck` → `pnpm test` + `pnpm test:integration` (disposable PG on :55432; needs `TEST_DATABASE_URL`) covering definition/capability resolution, required-block validation, capability-violation rejection, subject validation, type-immutability, rendering (required-block gate, variable resolution, visibility evaluation, action-URL injection), preview-as-attendee parity, and migration → dashboard capability→affordance mapping, required-block guard, subject field, PreviewAsDialog → `pnpm verify` → `pnpm ai:check`.
