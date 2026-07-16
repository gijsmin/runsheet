/**
 * Expanded starts where a side-by-side roster + detail is comfortable:
 * every iPad orientation qualifies (portrait 11" is 834pt), every iPhone
 * portrait stays compact.
 */
export const EXPANDED_MIN_WIDTH = 700;

export type WidthClass = "compact" | "expanded";

export const widthClass = (width: number): WidthClass =>
  width >= EXPANDED_MIN_WIDTH ? "expanded" : "compact";
