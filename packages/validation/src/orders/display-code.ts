/**
 * Renders an order display code as `ORD-${displayNumber}` (for example
 * `ORD-42`). No zero-padding, no fixed width. The rendered string is never
 * stored (docs/ai/CONVENTIONS.md §Display IDs).
 */
export const formatOrderDisplayCode = (displayNumber: number): string =>
  `ORD-${displayNumber}`;
