/**
 * English-only pluralization. The app has no i18n runtime yet; `src/copy` is
 * the single seam a message catalog would replace, so no screen ever builds a
 * status sentence out of unrelated fragments.
 */
export const plural = (count: number, one: string, other: string): string =>
  count === 1 ? one : other;
