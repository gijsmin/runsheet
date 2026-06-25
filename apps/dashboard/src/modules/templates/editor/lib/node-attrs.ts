/**
 * Coercers for loosely-typed ProseMirror node attributes. The node-views and
 * block-config panels read attrs as `unknown` (and via {@link liveBlockAttrs}),
 * so these narrow them to the editor's expected shapes with a safe fallback.
 */
export const str = (value: unknown): string =>
  typeof value === "string" ? value : "";

export const bool = (value: unknown): boolean => value === true;

export const arr = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
