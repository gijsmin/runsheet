# Editor bubble-menu system

Dashboard-local contextual menus for the Template Editor (Tiptap v3). One generic
foundation drives every selection-anchored surface — links, variable tokens,
images, and blocks — on desktop and mobile. Nothing here is exported outside the
`templates/editor` module; there is no `@runsheet/editor` package.

## Layers

| Layer | Files | Responsibility |
|---|---|---|
| **A — derivation** (pure) | `types.ts`, `derive-editor-bubble-surface.ts`, `use-editor-bubble-surface.ts` | A primitive snapshot of the selection → the single active `EditorBubbleSurface` (`link \| variable \| image \| block`) or `null`. Encodes precedence (link wins) + suppression (drag / configure / read-only / dismissed). No DOM, no React in the pure part. |
| **B — anchors** | `anchors.ts` | Resolve a position/range to a Floating-UI reference: `resolveLinkAnchor`, `resolveTextRangeAnchor`, `resolveNodeAnchor`, `resolveVariableAnchor`, `resolveImageAnchor`. Lazy, null-safe, never stores DOM. |
| **C — positioning** | `use-floating-node-bubble.ts` | `@floating-ui/react-dom` only (no full `@floating-ui/react`, no focus trap). offset/flip/shift/size, `inline()` for text ranges. |
| **D — chrome** | `editor-bubble-chrome.tsx` | The shared visual shell (`role="toolbar"` + overlay tokens). Presentation only. |

## Surfaces

- **Link** — `text-surface-bubble.tsx` (desktop: Tiptap `BubbleMenu` from
  `@tiptap/react/menus`, a stable `shouldShow`) and `mobile/link-edit-sheet.tsx`
  (mobile: bottom Sheet). Body: `content/link-bubble-content.tsx`.
- **Node** (block / variable / image) — `node-surface-bubble.tsx` (desktop:
  custom Floating-UI bubble + chrome) and `mobile/mobile-surface-bar.tsx`
  (mobile: docked bar; Configure opens the `BlockConfigSurface` bottom Sheet).
  Bodies: `content/block-bubble-content.tsx`, `content/variable-bubble-content.tsx`,
  `content/image-bubble-content.tsx` (+ `blockBubbleAriaLabel`).

## Coordinator

`editor-contextual-surfaces.tsx` (`EditorContextualSurfaces`) is the single place
that decides which surface shows. `TemplateEditor` renders it once and stays
focused on layout / canvas / properties / config Dialog-Sheet.

- Derives the active surface with `useEditorBubbleSurface` and enforces
  "exactly one visible": the link surfaces self-show; the node surfaces show when
  `surface.type` is `block/variable/image` (a `link` result keeps them closed).
- Owns only a sticky `dismissedIdentity` (per `getEditorBubbleSurfaceIdentity`):
  a dismissal sticks to its surface and is forgotten once the selection moves to
  a different surface. Drag/configure suppression comes from the derivation.
- Read-only is **not** a suppression input — node surfaces still render with
  disabled controls; the link surface self-suppresses via `editor.isEditable`.

## Adding a surface

1. If it anchors to a node, add a `content/<x>-bubble-content.tsx` body and route
   it in the coordinator by `selected.kind` (desktop `NodeSurfaceBubble`, mobile
   `MobileSurfaceBar`). Use `resolveVariableAnchor`-style anchors for inline atoms.
2. If it anchors to a text/mark range, prefer the Tiptap `BubbleMenu` backend
   (keep its props **stable** — unstable `shouldShow`/`options` dispatch
   transactions and can loop).
3. Large forms stay in `BlockConfigSurface` / `ConfigureVisibilityRuleDialog`
   (Dialog/Sheet), opened via the surface's **Configure** action — not inline.

## Testing

Pure helpers have colocated Vitest `*.test.ts` (e.g. the precedence ladder).
Component behavior is covered by Storybook stories run via
`pnpm --filter @runsheet/dashboard storybook:test` — fake-anchor stories for the
primitives, real-editor stories (`text-surface-bubble.stories`,
`core/template-editor.stories`) for integrated behavior.
