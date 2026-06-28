# 11. Properties and styling

> **Superseded framing (2026-06-28).** This task documents the **shipped foundation** and was written under the earlier scope. Current model: the typed block-based template editor — content is a strict **`TemplateDocument`** (Tiptap is editor-only), briefing **rendering** + conditional **evaluation** are built, **preview is reintroduced** (preview-as-attendee via the real render path), blocks have **categories + capabilities** with server-side **required-block** validation, email types have a **subject**, and `order_page`/`order_email` are partner **worksheet/workflow** surfaces (not payments). Authoritative: [spec](../../specs/0031-event-templates-foundation.md) · [plan](../template-editor-implementation-plan.md) · [README](README.md).

Status: **planned**

Layer: **frontend + design-system**

## Spec Section

0031 §"Simple style configuration" / §"UI Notes" (properties panel).

## Design references

- `docs/designs/templates/editor.properties.png` — **partial**: implement only the simplified style fields.
- `docs/designs/templates/editor.selected-block.png`

## Goal

Build the properties panel — a **simplified** global styles form, a selected-block inspector, and explicit save states — wiring style and block config into the save payload. Only the agreed simple style fields; no advanced styling.

## Dependencies

- 10 (editor core + selection events).

## Scope

- **Properties shell** (`components/properties-panel.tsx`): Template-styles / Selected-block tabs.
- **Template styles form** — only: `pageBackground`, `contentBackground`, `accentColor`, `textColor`, `mutedTextColor`, `borderColor` (`ColorPicker`), `contentWidth`, `cardRadius` (numeric), `paddingDensity?` (`compact|comfortable|spacious`). Edits `TemplateStyleConfiguration`. Changes are **previewed live in the editor canvas** (mapped to `--tpl-*` CSS variables on the canvas root via `getTemplateStyleVars`); an info note that styles are previewed here and saved with the template. The live preview is **not** runtime rendering — final page/email rendering and variable resolution stay deferred.
- **Selected-block inspector** — per-block config bound to the selected node's `attrs`, validated by the block `configSchema` (e.g. `attendee_table` columns/filters/sort/empty behavior). Order/email block config rendered only for those (gated) types.
- **Save states** — explicit `idle/dirty/saving/saved/error` machine + footer ("Unsaved changes" → "Saving…" → "Saved"); calls one `updateTemplate` with `{ name, type, status, content: validatedDocument, styleConfiguration }`. **Not** autosave.

## Non-scope

- Per-block styling, typography, shadows, advanced spacing, table styling, email-client controls, component-level overrides, custom CSS, theme inheritance, button theme variants beyond basics (all deferred).
- Mobile sheet presentation (task 12 mounts the same panel in a sheet).

## Implementation Notes

- Design-system tokens only; hex values come from `ColorPicker`. No hardcoded brand hex in components — defaults from tokens.
- The same `BlockConfigPanel`/styles components are reused by the mobile sheet (task 12) — keep them presentation-only, bound to the shared editor state.

## Likely Files / Modules

- `apps/dashboard/src/modules/templates/editor/components/{properties-panel,template-styles-form,block-config-panel}.tsx`
- `apps/dashboard/src/modules/templates/components/save-bar.tsx`

## Acceptance Criteria

- [ ] Styles persist to `styleConfiguration`; only the simple fields are present.
- [ ] No advanced styling controls exist.
- [ ] Selected-block config updates node `attrs` and validates against `configSchema`.
- [ ] Explicit save/saving/saved/error states; one `updateTemplate` per save; content is the validated document.
- [ ] Properties panel validated against `docs/designs/templates/editor.properties.png` (simplified subset only) and `editor.selected-block.png`; advanced styling controls intentionally omitted.

## Test Expectations

- [ ] Logic: style serialize/deserialize round-trip; block config attr updates.
- [ ] Play/manual: save state transitions; design-system token usage.

## Implemented (2026-06) — divergence from the original plan

A product-feedback polish pass reshaped several decisions above. Current state:

- **Styles panel — colours only.** Exposes the **template type** plus four colour
  fields: `pageBackground` (Surfaces) and `accentColor` / `textColor` /
  `mutedTextColor` / `borderColor` (Colors). `contentBackground`, `contentWidth`,
  `cardRadius`, and `paddingDensity` are **no longer editable** — they remain in
  `TemplateStyleConfiguration` (backward-compatible; still accepted in saved docs)
  but are fixed from `DEFAULT_TEMPLATE_STYLE`. The canvas uses a fixed width
  (`DEFAULT_TEMPLATE_STYLE.contentWidth`) and one balanced padding (`p-6 md:p-8`).
  The "styles change only the rendered page" info note and the "saved as
  structured JSON" save-bar copy were removed; the canvas label / px metadata and
  the Edit/Render-preview segmented control were removed (device toggle moved to
  the toolbar, desktop-only).
- **Colour control.** Each field is an inline divided swatch strip + a "+" custom
  swatch that opens the new reusable **`@runsheet/ui` `ColorSpectrum`** (draggable
  saturation/value area + hue slider + hex input, `lib/color.ts`). The original
  popover `colorpicker.tsx` is retained unchanged for non-template callers
  (guestlists, event create).
- **Variable tokens / visibility rule** restyled neutral grey (`--tpl-token-bg`,
  no accent); variable tokens carry a `{ }` glyph and inherit text metrics.
- **Selected-block config** lives in the floating bubble toolbar / config surface
  (no separate "Selected block" tab); it now receives `templateType`.
- **Divider/atoms** are selectable via a padded hit band + the drag handle
  (click-to-select without breaking drag).
- **Image block** renders the real image (signed `file(id)` URL via
  `useTemplateImageUrls` → `resolveImageUrl`; `fileId`-only persisted) and gains
  optional `widthMode` ("normal"/"full"), `alignment`, and a draggable `width`
  (additive in `imageSchema`; no backend change — the `file(id)` query existed).
- **Button block** is **text-only** (label) with a read-only preset-destination
  hint by template type; the freeform `href`/`style` controls were removed (attrs
  kept for backward compatibility, no longer edited).
- **Links.** An inline **link bubble bar** (Floating UI, not a popover form)
  edits/opens/removes link marks with a safe-URL allowlist
  (`editor/lib/safe-url.ts`); a standalone **`link_block`** node is the freeform
  counterpart to the preset button. The editor Link mark stores **only `href`**
  (the default `target`/`rel`/`class` attrs broke the strict link-mark schema and
  emptied the document on save — dropping image previews).

Still deferred: runtime rendering, variable resolution, condition evaluation, and
tightening the persisted link / `map_link` / `link_block` href schema to the
safe-URL allowlist (currently enforced at editor input only).
