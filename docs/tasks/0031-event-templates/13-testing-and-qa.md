# 13. Testing and QA

> **Superseded framing (2026-06-28).** This task documents the **shipped foundation** and was written under the earlier scope. Current model: the typed block-based template editor — content is a strict **`TemplateDocument`** (Tiptap is editor-only), briefing **rendering** + conditional **evaluation** are built, **preview is reintroduced** (preview-as-attendee via the real render path), blocks have **categories + capabilities** with server-side **required-block** validation, email types have a **subject**, and `order_page`/`order_email` are partner **worksheet/workflow** surfaces (not payments). Authoritative: [spec](../../specs/0031-event-templates-foundation.md) · [plan](../template-editor-implementation-plan.md) · [README](README.md).

Status: **planned**

Layer: **shared + backend + frontend**

## Spec Section

0031 §"Test Plan".

## Goal

Add focused unit + integration coverage and a manual QA pass over the design screenshots; run the full verification toolchain.

## Dependencies

- All implementation tasks (02–12).

## Scope

- **Unit (shared/frontend):** `TemplateDocument` parse/validate; `TemplateStyleConfiguration` schema; variable-catalog per-type filtering; block-registry per-type filtering + email-safe set + future-disabled; **Tiptap↔document adapter** round-trip; `extractTemplateMediaFileIds`/`diffTemplateMedia`.
- **Minimal-extension policy check:** a test/assertion (or documented manual review) that the editor registers only the allow-listed Tiptap extensions.
- **Integration (backend):** template CRUD per type; `(event_id,type,lower(name))` uniqueness; workspace/event isolation; type-scoped content rejection; **referenced integrity** (type-change blocked, delete blocked, archive allowed); guestlist briefing selection (set/clear, wrong type/event/status, FK `restrict`); `template_media` validation matrix; activity rows (file_ids only, no URLs/storage keys).
- **Manual QA checklist — every design PNG in `docs/designs/templates/`:**
  - `docs/designs/templates/editor.png` — in scope (match)
  - `docs/designs/templates/editor.scoped-blocks.png` — in scope, type-scoped (match)
  - `docs/designs/templates/editor.variable-picker.png` — in scope, authoring-only (match)
  - `docs/designs/templates/editor.selected-block.png` — in scope (match)
  - `docs/designs/templates/editor.mobile.png` — in scope (match)
  - `docs/designs/templates/editor.insert-block.mobile.png` — in scope (match)
  - `docs/designs/templates/editor.selected-block.mobile.png` — in scope (match)
  - `docs/designs/templates/editor.properties.png` — **partial** (verify only the simplified style fields render; advanced controls absent)
  - `docs/designs/templates/editor.properties.mobile.png` — **partial** (simplified styling)
  - `docs/designs/templates/editor.locked-template.png` — **replaced** by the referenced indicator (verify no locked-editor state)
  - `docs/designs/templates/conditional-dialog.png` — in scope (visibility-rule builder)
  - `docs/designs/templates/conditional-dialog.empty-incomplete.png` — in scope (empty / incomplete-rule states)
  - `docs/designs/templates/conditional-dialog.mobile.png` — in scope (mobile sheet)
  - `docs/designs/templates/editor.preview-mode.png` — **removed** (render preview dropped; verify no render/preview tab exists)
  - `docs/designs/templates/editor.preview.mobile.png` — **removed** (verify absent)
  - `docs/designs/templates/components.png` — reference only
- **Toolchain:** `pnpm codegen`, `pnpm typecheck` (run `tsc`/`vitest` directly — `check:gql` crashes on Node 24), `pnpm test`, `pnpm test:integration` (disposable PG on :55432 with `TEST_DATABASE_URL`), `pnpm verify`.

## Non-scope

- Rendering/preview tests (out of scope by design).

## Implementation Notes

- Integration suites silently skip without `TEST_DATABASE_URL`; spin up a disposable PG on port 55432.
- Mirror the guestlists/items integration-test structure.

## Likely Files / Modules

- `packages/validation/src/templates/*.test.ts`
- `apps/api/src/modules/templates/*.integration.test.ts`
- `apps/dashboard/src/modules/templates/**/*.test.ts`

## Acceptance Criteria

- [ ] Unit + integration suites green; type-scoped validation and integrity covered.
- [ ] Activity tests assert no URLs/storage keys.
- [ ] Manual QA checklist covers **every** PNG in `docs/designs/templates/`, explicitly marking `editor.preview-mode.png` & `editor.preview.mobile.png` removed (render preview dropped), the `conditional-dialog.*` screenshots in scope, `editor.locked-template.png` replaced (referenced indicator), and `editor.properties.png` & `editor.properties.mobile.png` partial (simplified styling).
- [ ] `pnpm verify` passes.

## Test Expectations

- [ ] As enumerated in Scope; each backend acceptance criterion from tasks 04–08 has a corresponding integration assertion.
