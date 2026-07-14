/**
 * Width-based responsive classes (Material window-size-class breakpoints).
 * Resolution keys off available width, never device model or orientation, so
 * iPad multitasking splits (arbitrary widths) map correctly. Pure so it is
 * unit-tested and shared by the hook.
 */
export type LayoutClass = "compact" | "medium" | "expanded";

const MEDIUM_MIN_WIDTH = 600;
const EXPANDED_MIN_WIDTH = 840;

export const resolveLayoutClass = (width: number): LayoutClass => {
  if (width >= EXPANDED_MIN_WIDTH) return "expanded";
  if (width >= MEDIUM_MIN_WIDTH) return "medium";
  return "compact";
};

/** Master-list width in the expanded split view; the detail pane takes the rest. */
export const SPLIT_MASTER_WIDTH = 380;

/** Content max-widths so wide layouts center instead of stretching controls. */
export const CONTENT_MAX_WIDTH = { auth: 420, form: 640 } as const;
