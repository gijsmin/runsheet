# 10. Dashboard-local editor core

> **Superseded framing (2026-06-28).** This task documents the **shipped foundation** and was written under the earlier scope. Current model: the typed block-based template editor — content is a strict **`TemplateDocument`** (Tiptap is editor-only), briefing **rendering** + conditional **evaluation** are built, **preview is reintroduced** (preview-as-attendee via the real render path), blocks have **categories + capabilities** with server-side **required-block** validation, email types have a **subject**, and `order_page`/`order_email` are partner **worksheet/workflow** surfaces (not payments). Authoritative: [spec](../../specs/0031-event-templates-foundation.md) · [plan](../template-editor-implementation-plan.md) · [README](README.md).

Status: **planned**

Layer: **frontend**

## Spec Section

0031 §"Editor architecture" (dashboard-local, config-driven, minimal Tiptap).

## Design references

- `docs/designs/templates/editor.png`
- `docs/designs/templates/editor.scoped-blocks.png`
- `docs/designs/templates/editor.variable-picker.png`
- `docs/designs/templates/editor.selected-block.png`

## Goal

Build the Tiptap editor entirely under `apps/dashboard/src/modules/templates/editor/`, with minimal extensions, strict Tiptap↔`TemplateDocument` adapters, a config-driven core (injected dependencies), type-scoped variable picker + insert menu, static and dynamic-placeholder blocks, and media insertion via an injected upload handler. Tiptap is an implementation detail; every save passes through validation.

## Dependencies

- 02 (contracts/validators), 03 (catalog/registry), 09 (shell composes + supplies deps).

## Scope

- **Structure** under `apps/dashboard/src/modules/templates/editor/`: `core/{template-editor.tsx,use-template-editor.ts,editor-state.ts}`, `extensions/{variable-node.ts,static-block-nodes.ts,dynamic-placeholder-node.ts}`, `components/{editor-toolbar,editor-canvas,variable-picker,insert-menu,selected-block-controls}.tsx`, `adapters/{tiptap-to-template-document.ts,template-document-to-tiptap.ts}`.
- **Minimal Tiptap extensions only:** Document, Paragraph, Text, Heading (allowed levels), Bold, Italic, Link, History; BulletList/OrderedList/ListItem only if in the v1 toolbar; Placeholder if needed; custom `variable` inline atom node; custom static/dynamic block nodes. No blind StarterKit; none of tables/collab/comments/mentions/typography/code-block/dropcursor/gapcursor/task-lists/text-align/underline/strike/highlight/color/image-resize/AI.
- **Config-driven core props:** `{ templateType, content, variableCatalog, blockRegistry, styleConfiguration, readOnly, uploadHandler, onChange, onSelectionChange }`. The core imports **no** GraphQL hooks, route params, save mutations, or domain modules.
- **Strict adapter boundary:** `templateDocumentToTiptapDoc(doc)` on load; `tiptapDocToTemplateDocument(json)` on change; **every save path runs `validateTemplateContent(_, templateType)`** before `onChange` emits the persisted document. Never emit raw Tiptap JSON.
- **Variable token + picker:** `variable` inline atom renders the catalog `labelKey`; picker (Tabs + scope groups) filtered by `templateType`; stale token → neutral "unknown variable".
- **Insert menu:** built from the **type-scoped** block registry; `future` blocks disabled; static + dynamic-placeholder grouped.
- **Dynamic placeholder blocks:** insertable + configurable; render an editor-only placeholder (sample structure) with a "Resolves when rendered" / "Placeholder only" badge; never fetch or resolve.
- **Selected-block state:** drives `onSelectionChange` for the inspector (task 11).
- **Block actions:** configure / delete / duplicate operate on the in-document structure (template-level duplication is out of scope).
- **Media insertion:** via the injected `uploadHandler` (the shell wires `use-file-upload.ts`); embed the returned `fileId` into node attrs.

## Non-scope

- Properties/styling panel (task 11); mobile sheets (task 12); any data fetching/resolution.

## Implementation Notes

- The adapters are pure and unit-tested. Keep node definitions small; one node concern per file.
- The editor receives catalog/registry as props (from the shell) — it does not import the registry singletons directly, keeping it reusable.

## Likely Files / Modules

- `apps/dashboard/src/modules/templates/editor/{core,extensions,components,adapters}/*`
- consumes `apps/dashboard/src/modules/templates/editor/registries/*` (task 03) via props from the shell

## Acceptance Criteria

- [ ] **No `@runsheet/editor`/`packages/editor`** created; editor lives under the dashboard module.
- [ ] **No unused Tiptap extensions** included.
- [ ] The core does **not** import GraphQL hooks, route params, or save mutations.
- [ ] Only type-allowed variables/blocks are insertable; dynamic blocks never fetch/resolve.
- [ ] Media stores `fileId` only; **all saves pass through `TemplateDocument` validation**.
- [ ] Toolbar / canvas / insert-menu / variable-picker / selected-block validated against `docs/designs/templates/editor.png`, `editor.scoped-blocks.png`, `editor.variable-picker.png`, `editor.selected-block.png`.

## Test Expectations

- [ ] Unit: Tiptap↔document adapters round-trip; out-of-type insert prevented; stale variable renders safely.
- [ ] Logic: registry/catalog filtering by type; future blocks disabled.
- [ ] Play/manual: insert variables/blocks/media; dynamic-block placeholder + badge.
