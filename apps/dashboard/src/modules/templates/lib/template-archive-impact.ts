/**
 * Pure decision for the template archive flow: whether archiving a template
 * should first warn about broadened briefing exposure. A template referenced by
 * one or more guestlist briefing slots (`referencedByCount > 0`) means those
 * guestlists would fall back to a less-specific template or no briefing, so the
 * caller shows a confirmation dialog first; otherwise it archives directly.
 */
export const templateArchiveNeedsImpactWarning = (
  referencedByCount: number,
): boolean => referencedByCount > 0;
