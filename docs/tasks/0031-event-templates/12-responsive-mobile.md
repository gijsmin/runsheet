# 12. Responsive / mobile

> **Superseded framing (2026-06-28).** This task documents the **shipped foundation** and was written under the earlier scope. Current model: the typed block-based template editor — content is a strict **`TemplateDocument`** (Tiptap is editor-only), briefing **rendering** + conditional **evaluation** are built, **preview is reintroduced** (preview-as-attendee via the real render path), blocks have **categories + capabilities** with server-side **required-block** validation, email types have a **subject**, and `order_page`/`order_email` are partner **worksheet/workflow** surfaces (not payments). Authoritative: [spec](../../specs/0031-event-templates-foundation.md) · [plan](../template-editor-implementation-plan.md) · [README](README.md).

Status: **planned**

Layer: **frontend**

## Spec Section

0031 §"UI Notes" (mobile/accessibility).

## Design references

- `docs/designs/templates/editor.mobile.png`
- `docs/designs/templates/editor.insert-block.mobile.png`
- `docs/designs/templates/editor.properties.mobile.png` — **partial**: simplified styles.
- `docs/designs/templates/editor.selected-block.mobile.png`

## Goal

Provide the mobile editor experience by mounting the same editor state and the same config/inspector components inside bottom sheets, with correct focus and keyboard behavior. One editor state, two chromes.

## Dependencies

- 10 (editor core), 11 (properties/inspector components).

## Scope

- **Mobile toolbar:** compact toolbar; bounded inner-scroll off the `h-svh` shell (`h-full` + inner `overflow-y-auto` + `shrink-0` footer); sticky save footer.
- **Insert bottom-sheet:** the type-scoped insert menu in a `Sheet side="bottom"`; focus trap; search.
- **Properties bottom-sheet:** the **same** template-styles / selected-block panel from task 11 mounted in a bottom sheet — bound to the shared editor state (no duplicated state).
- **Selected-block inspector:** in the sheet for the selected node.
- **Focus & keyboard:** escape closes sheets/menus; visible focus; selected-block focus state; no toolbar overlap on narrow viewports.

## Non-scope

- New components (reuse task 10/11 components); any new editor state model.

## Implementation Notes

- `WorkspaceDetailLayout` already swaps list/detail on narrow viewports; extend the responsive contract from list/detail to canvas/config by choosing `WorkspaceSide` (desktop) vs `Sheet` (mobile) as the container for the same panel.
- Follow the dashboard mobile bounded-scroll rules; avoid `min-h-screen`/body-scroll patterns that break the sticky footer.

## Likely Files / Modules

- `apps/dashboard/src/modules/templates/editor/components/{insert-menu,properties-panel,selected-block-controls}.tsx` (responsive containers)
- `apps/dashboard/src/modules/templates/components/template-detail.tsx` (mobile composition)

## Acceptance Criteria

- [ ] Mobile and desktop share one editor state; selecting a block shows its config in whichever chrome is mounted.
- [ ] Insert and properties bottom-sheets trap focus and restore it on close.
- [ ] No toolbar overlap on narrow viewports; bounded inner-scroll with a sticky footer.
- [ ] Mobile UI validated against `docs/designs/templates/editor.mobile.png`, `editor.insert-block.mobile.png`, `editor.properties.mobile.png` (simplified), `editor.selected-block.mobile.png`.

## Test Expectations

- [ ] Play/manual: bottom-sheet insert + properties; focus trap; escape; narrow-viewport layout.
