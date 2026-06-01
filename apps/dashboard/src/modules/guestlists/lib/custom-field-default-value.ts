import type { OptionDraft } from "@/modules/guestlists/lib/guestlist-form";

/** Returns trimmed option labels that can be used as default values. */
export const getDefaultValueOptionLabels = (
  options: readonly OptionDraft[],
): string[] => {
  const labels: string[] = [];
  for (const option of options) {
    const trimmed = option.label.trim();
    if (trimmed.length === 0) continue;
    if (labels.includes(trimmed)) continue;
    labels.push(trimmed);
  }
  return labels;
};

/** Parses a comma-separated multi-select default string into visible labels. */
export const parseMultiSelectDefaultLabels = (value: string): Set<string> => {
  if (!value) return new Set();
  return new Set(
    value
      .split(",")
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > 0),
  );
};

/** Serializes selected multi-select labels in option order. */
export const formatMultiSelectDefaultValue = ({
  optionLabels,
  selectedLabels,
}: {
  optionLabels: readonly string[];
  selectedLabels: ReadonlySet<string>;
}): string =>
  optionLabels.filter((entry) => selectedLabels.has(entry)).join(", ");
