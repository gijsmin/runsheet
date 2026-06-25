/**
 * How a template's "Used by" cell is rendered.
 *
 * The backend only exposes `referencedByCount` (guestlists whose briefing slot
 * points at a `briefing_page` template), so live data resolves to `count` or
 * `none`. The `named` variant is produced only by Storybook fixtures to
 * reproduce the design's named connections (e.g. "Default attendee flow") —
 * production never emits it until connections are modelled server-side.
 */
export type UsedByDescriptor =
  | { kind: "none" }
  | { kind: "count"; count: number }
  | { kind: "named"; label: string; href?: string };

/** Derives the used-by descriptor from the only signal available today. */
export const deriveTemplateUsedBy = (
  referencedByCount: number,
): UsedByDescriptor =>
  referencedByCount > 0
    ? { kind: "count", count: referencedByCount }
    : { kind: "none" };
