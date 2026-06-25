/**
 * Shared hover / active treatment for the editor's icon control buttons — the
 * toolbar above the canvas (format toggles, device preview) and the contextual
 * bubble menus (image / link / variable controls). The design-system `ghost` and
 * `secondary` variants resolve to near-white fills in light mode, so a button's
 * hover and its toggled-"on" state barely register on the toolbar/bubble surface.
 * These neutral `--foreground` overlays read clearly on both surfaces in light
 * and dark, with a deliberate step up: hover < active < active-hover. Pair with
 * `variant="ghost"`; toggle buttons drive the active state via `aria-pressed`.
 */
export const EDITOR_ICON_BUTTON_CLASS =
  "hover:bg-foreground/10 hover:text-foreground aria-pressed:bg-foreground/20 aria-pressed:text-foreground aria-pressed:hover:bg-foreground/25 aria-expanded:bg-foreground/15 aria-expanded:text-foreground";
