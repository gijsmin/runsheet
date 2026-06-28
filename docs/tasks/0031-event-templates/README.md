# 0031 Event Templates — Tasks

Status: **updated 2026-06-28** — the foundation is **shipped**; the current work is the typed block-based **formalization** layer. This README supersedes the earlier "greenfield, edit-only, render preview removed" framing.

## Spec & plan

- Canonical spec: [`docs/specs/0031-event-templates-foundation.md`](../../specs/0031-event-templates-foundation.md) — rewritten as the typed block-based template editor spec.
- Phased plan: [`docs/tasks/template-editor-implementation-plan.md`](../template-editor-implementation-plan.md) — Phases 0–7 (formalization + gap-filling + reconciliation).
- Domain model: [`templates.md`](../../domains/templates.md), [`template-blocks.md`](../../domains/template-blocks.md), [`template-rendering.md`](../../domains/template-rendering.md).

## Corrected model (read before any task here)

The earlier task framing is **superseded**. The current model:

- Persisted content is a strict, versioned **`TemplateDocument`** (typed blocks). **Tiptap is the editor runtime/adapter only — not the stored model.**
- Templates are **typed**; type is chosen at creation and **immutable**. Four types: `briefing_page`, `attendee_email`, `order_page`, `order_email`. **No** `invitation_response_page`.
- Briefing **rendering** and conditional **evaluation** are **built** ([0037](../../specs/0037-external-briefing-page.md)); **preview is reintroduced** (preview-as-attendee through the real render path). The editor is **not** "edit-only," and preview is **not** removed.
- Blocks have a **category** (system/editable/hybrid) and a **`BlockCapabilities`** matrix; required system/hybrid blocks and locked action URLs are validated **server-side**.
- Email types have a **subject**.
- `order_page` is the partner **order worksheet** (external order portal; partner link e.g. `/o/{token}`, canonical route owned by Orders [0033]); `order_email` is partner-order **workflow** email. **Not** payments/checkout/invoice/cart.

## Shipped foundation (tasks 01–14, historical baseline)

Tasks 01–14 below describe the **greenfield foundation that shipped** (data model, CRUD, `template_media`, guestlist briefing write path, permissions/activity, shared Zod contracts, type-scoped catalogs, the dashboard-local Tiptap editor, properties/styling, mobile, tests, docs). They are retained as a **historical baseline**. Where a task contradicts the current model (e.g. "renders nothing," "render preview removed," "conditions never evaluated," "Tiptap is the source of truth," "order summary/payment"), the **rewritten spec and the phased plan are authoritative**.

| # | Task file | Layer | Original topic (foundation) |
|---|---|---|---|
| 01 | [spec-rewrite-and-scope-freeze](01-spec-rewrite-and-scope-freeze.md) | docs | (historical) original scope freeze — superseded by the 2026-06-28 rewrite |
| 02 | [shared-validation-contracts](02-shared-validation-contracts.md) | shared | Zod `TemplateDocument`/style/media helpers |
| 03 | [template-types-variable-catalog-block-registry](03-template-types-variable-catalog-block-registry.md) | shared + frontend | Type-scoped catalog + block registry |
| 04 | [backend-schema-enums-repositories](04-backend-schema-enums-repositories.md) | backend | Enums, `templates` table, repo, guestlist FK |
| 05 | [graphql-module-crud-validation](05-graphql-module-crud-validation.md) | backend | SDL, module, CRUD, validation |
| 06 | [permissions-and-activity](06-permissions-and-activity.md) | backend | `event.templates.manage`, `template.*` activity |
| 07 | [template-media-and-files](07-template-media-and-files.md) | backend | `template_media` kind + validation |
| 08 | [guestlist-integration](08-guestlist-integration.md) | backend + frontend | Briefing assignment write path + selector |
| 09 | [dashboard-templates-shell](09-dashboard-templates-shell.md) | frontend | List + editor route, modes, states |
| 10 | [dashboard-local-editor-core](10-dashboard-local-editor-core.md) | frontend | Tiptap editor core + adapters |
| 11 | [properties-and-styling](11-properties-and-styling.md) | frontend | Properties panel, simple styles |
| 12 | [responsive-mobile](12-responsive-mobile.md) | frontend | Mobile sheets + behavior |
| 13 | [testing-and-qa](13-testing-and-qa.md) | shared + backend + frontend | Unit + integration + QA |
| 14 | [documentation](14-documentation.md) | docs | Contracts + capabilities + deferrals |

## Current work (formalization phases)

The new work is the phased plan in [`template-editor-implementation-plan.md`](../template-editor-implementation-plan.md):

- **Phase 1** — domain-model formalization (template definitions, block categories, `BlockCapabilities`, required/default blocks, required-block validation) in `packages/validation`.
- **Phase 2** — persistence & migration (`subject` column, type immutability, default-block seeding, required-block backfill).
- **Phase 3** — shared `renderTemplate` (generalize briefing; required-block gate; server-managed action-URL injection).
- **Phase 4** — editor alignment to capabilities + subject + section titles + PreviewAsDialog.
- **Phase 5** — per-type behavior composed from the definition registry.
- **Phase 6** — integration (preview-as-attendee now; attendee/order email send + order worksheet rendering as future-seam).
- **Phase 7** — validation, tests, cleanup.

> **Granular task files for Phases 1–7 are generated from the rewritten spec by the task-planner.** This README + the phased plan are the current source of truth; the 01–14 files above are the shipped-foundation baseline.

## Cross-spec dependencies

- **0004 (Files):** `createFileUpload`/`completeFileUpload` + `loadLinkableFile` reused for `template_media`.
- **0026 (Guestlists):** briefing assignment (now via `template_assignments`, [0038](../../specs/0038-template-assignment-and-guestlist-segment-matching.md)).
- **0029 (Attendees) / 0030 (Partners):** back `attendee.*` / `partner.*` variable scopes (`partner.*` shipped).
- **0032 / 0033 (Orders):** **draft** → `order.*` is a forward-seam; `order_page` worksheet rendering and `order_email` send depend on these.
- **0037 (Briefing render):** the built render pipeline this work generalizes.

## Out of scope

`invitation_response_page` · payment/checkout/invoice/cart modeling for order surfaces (future) · template-level duplication · template versioning · cross-event cloning · configurable order-worksheet steps · a shared editor package (`@runsheet/editor`) · any template type beyond the four · `purpose`/subtype.
