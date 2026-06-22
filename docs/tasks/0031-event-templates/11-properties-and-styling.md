# 11. Properties and styling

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
