/**
 * Shared resting / hover / active treatment for the editor's icon control
 * buttons — the dark floating text toolbar and the contextual bubble menus
 * (image / link / variable controls). The design-system `ghost` and `secondary`
 * variants resolve to dim fills, so at rest the icons barely register on the
 * dark bar and the hover/toggled-"on" states are hard to tell apart. We set a
 * clear resting tint (`--foreground` at 80%) and a deliberate step up via
 * neutral `--foreground` overlays — resting < hover < active < active-hover —
 * which read on both surfaces in light and dark. The `transition-colors` keeps
 * the state changes smooth. Pair with `variant="ghost"`; toggle buttons drive
 * the active state via `aria-pressed`.
 */
export const EDITOR_ICON_BUTTON_CLASS =
  "text-foreground/80 transition-colors hover:bg-foreground/10 hover:text-foreground aria-pressed:bg-foreground/20 aria-pressed:text-foreground aria-pressed:hover:bg-foreground/25 aria-expanded:bg-foreground/15 aria-expanded:text-foreground";
