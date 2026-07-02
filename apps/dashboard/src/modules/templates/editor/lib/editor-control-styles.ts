import type { CSSProperties } from "react";

/**
 * Inline colour for an editor variable pill — tinted with the live template
 * accent (NOT the fixed app brand) so every variable chip, in the managed-block
 * previews, the section rich text and the email subject alike, mirrors the
 * rendered page's accent. Pair with `VARIABLE_PILL_CLASS`.
 */
export const VARIABLE_PILL_STYLE: CSSProperties = {
  backgroundColor: "var(--tpl-accent-soft)",
  color: "var(--tpl-accent)",
  borderColor: "color-mix(in srgb, var(--tpl-accent) 22%, transparent)",
};

/**
 * Layout + type for an editor variable pill: a compact monospace token chip with
 * no leading icon — the monospace face plus the accent tint reads as a variable
 * (matches the v3 design, which drops the `{ }` glyph).
 */
export const VARIABLE_PILL_CLASS =
  "inline-flex select-none items-center rounded-sm border px-1.5 py-0.5 font-medium font-mono leading-tight";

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
  "!bg-transparent !text-white transition-colors hover:!bg-foreground/10 hover:!text-white aria-pressed:!bg-foreground/20 aria-pressed:!text-white aria-pressed:hover:!bg-foreground/25 aria-expanded:!bg-foreground/15 aria-expanded:!text-white disabled:opacity-100 disabled:!bg-transparent disabled:!text-white";
