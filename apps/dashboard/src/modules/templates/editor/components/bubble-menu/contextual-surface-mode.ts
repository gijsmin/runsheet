/**
 * Pure surface-mode selection for the contextual coordinator (Phase 3). Decides
 * which single contextual editor surface is shown — the link surface, the
 * (legacy) block toolbar/bar, or none — so the coordinator holds no pile of
 * inline booleans. Link wins over block (e.g. a link inside a callout);
 * drag-reordering or an open config modal suppress block UI.
 */
export type ContextualSurfaceMode = "link" | "block" | "none";

export type ContextualSurfaceModeInput = {
  /** A link mark is active at the current selection. */
  linkActive: boolean;
  /** The toolbar's explicit create-link flow is open. */
  linkCreateOpen: boolean;
  /** A configurable block is selected and its contextual UI is open (sticky). */
  blockContextOpen: boolean;
  /** Block UI is suppressed (drag-reordering or a config Dialog/Sheet is open). */
  suppressed: boolean;
};

export const deriveContextualSurfaceMode = (
  input: ContextualSurfaceModeInput,
): ContextualSurfaceMode => {
  if (input.linkActive || input.linkCreateOpen) return "link";
  if (input.blockContextOpen && !input.suppressed) return "block";
  return "none";
};
