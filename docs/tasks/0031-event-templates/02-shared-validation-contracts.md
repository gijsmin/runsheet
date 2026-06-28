# 02. Shared validation contracts

> **Superseded framing (2026-06-28).** This task documents the **shipped foundation** and was written under the earlier scope. Current model: the typed block-based template editor — content is a strict **`TemplateDocument`** (Tiptap is editor-only), briefing **rendering** + conditional **evaluation** are built, **preview is reintroduced** (preview-as-attendee via the real render path), blocks have **categories + capabilities** with server-side **required-block** validation, email types have a **subject**, and `order_page`/`order_email` are partner **worksheet/workflow** surfaces (not payments). Authoritative: [spec](../../specs/0031-event-templates-foundation.md) · [plan](../template-editor-implementation-plan.md) · [README](README.md).

Status: **planned**

Layer: **shared**

## Spec Section

0031 §"Editor architecture" / §"Data model" — the persisted `TemplateDocument` + style configuration contracts.

## Goal

Add the strict, Zod-validated contracts that **both backend and frontend** use to validate persisted template content and style, plus media helpers — so the dashboard never persists arbitrary Tiptap JSON and the backend re-validates the same shape. No UI, no Tiptap, no editor package.

## Dependencies

- 01 (approved spec, frozen types).

## Scope

- `TemplateDocument` Zod schema: root `{ type:"doc", version:1, content: BlockNode[] }`; node union (discriminated on `type`):
  - inline: `text` (+ marks `bold`/`italic`/`link`), `variable` atom `{ attrs:{ scope, key } }`.
  - static blocks: `paragraph`, `heading{level}`, `bulletList`/`orderedList`/`listItem`, `callout{tone}`, `button{label,style,href|variableHref}`, `divider`, `image{fileId,alt}`, `file_download{fileId,label}`, `map_link{href,label}`.
  - dynamic placeholder blocks: `attendee_table`, `credential_summary`, `assigned_items`, `confirmation_details`, `order_summary`, `order_items_table`, `order_deadline`, `partner_instructions`, `order_button`, `deadline_notice` — each with a typed `attrs` config.
  - `variable` and media nodes store **references only** (`scope`/`key`, `fileId`) — never resolved values or URLs.
- `TemplateStyleConfiguration` Zod schema: `{ version:1, pageBackground, contentBackground, accentColor, textColor, mutedTextColor, borderColor, contentWidth:number, cardRadius:number, paddingDensity?: "compact"|"comfortable"|"spacious" }` + `DEFAULT_TEMPLATE_STYLE`.
- Template-type constants + `TemplateType` type; `TemplateStatus`.
- Schemas/types for `VariableCatalogEntry` and `BlockDescriptor` **insofar as the backend validator needs them** (the per-type allow-list data + per-block `configSchema` live with task 03; this task defines the shapes/contracts they conform to).
- `validateTemplateContent(content: unknown, templateType: TemplateType)` — parses against `TemplateDocument`, then applies type-scoped checks (delegates allow-list membership to task 03's data), per-block `configSchema`, depth/size caps. Returns a typed result or throws a structured error.
- `parseTemplateDocument(value: unknown): TemplateDocument` — tolerant narrowing at the `unknown` JSON boundary; malformed → minimal empty doc (`{type:"doc",version:1,content:[{type:"paragraph"}]}`).
- `extractTemplateMediaFileIds(content: unknown): string[]` — pure tree-walk, deduped, depth-bounded.
- `diffTemplateMedia(prev: unknown, next: unknown): { added: string[]; removed: string[] }`.

## Non-scope

- **No shared editor package.** No React components. No Tiptap nodes/UI. No Tiptap↔document adapters (those are dashboard-local, task 10).
- The concrete per-type allow-list **data** + presentation registries (task 03).
- Backend wiring (task 05).

## Implementation Notes

- Place under `packages/validation/src/templates/` and export from the package index. Mirror the existing `packages/validation/src/guestlists/` style.
- Keep schemas small and composable; one file per concern (`document.ts`, `style.ts`, `media.ts`, `index.ts`). No `any`; no `z.any()` for content — use discriminated unions.
- All helpers pure and individually unit-testable.
- Forward-compat: keep `version` fields; unknown keys rejected (strict) but additive node types should be easy to add.

## Likely Files / Modules

- `packages/validation/src/templates/{document,style,media,types,index}.ts`
- `packages/validation/src/index.ts` (re-export)
- `apps/dashboard/src/modules/templates/...` (re-export/import only, no logic here)

## Acceptance Criteria

- [ ] Backend and frontend can import and run `validateTemplateContent` against the same persisted shape.
- [ ] No arbitrary JSON accepted without validation; malformed input is normalized or rejected, never silently stored.
- [ ] `extractTemplateMediaFileIds` / `diffTemplateMedia` are pure and correct on nested docs.
- [ ] No `any`; no React/Tiptap imports in `@runsheet/validation`.

## Test Expectations

- [ ] Unit: valid docs round-trip; malformed → empty doc; depth/size caps enforced.
- [ ] Unit: media extract/diff over nested nodes, dedupe, add/remove sets.
- [ ] Unit: style schema fills defaults from partial input; rejects unknown keys.
