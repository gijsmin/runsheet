/**
 * Human form of a controlled relation-type key (`plus_one` → "Plus one").
 * The key set lives in `@runsheet/validation`; rendering derives from the key
 * so a new server key never renders as raw snake_case.
 */
export const relationTypeLabel = (key: string | null): string | null => {
  if (!key) return null;
  const words = key.split("_").filter((word) => word.length > 0);
  if (words.length === 0) return null;
  const sentence = words.join(" ");
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
};
