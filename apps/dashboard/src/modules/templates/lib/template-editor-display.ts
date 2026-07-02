/** Up-to-two-letter monogram from the first two words, or first two letters. */
export const initialsFromName = (name: string): string | undefined => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return undefined;
  const [first, second] = words;
  const letters =
    words.length === 1
      ? (first ?? "").slice(0, 2)
      : `${first?.[0] ?? ""}${second?.[0] ?? ""}`;
  return letters.toUpperCase() || undefined;
};

/** Display label for enum-like values, e.g. `ACCESS_PASS` to `Access Pass`. */
export const humanizeCategory = (value: string): string =>
  value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
