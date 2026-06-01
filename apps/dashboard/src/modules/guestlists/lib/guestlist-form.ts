import {
  generateCustomFieldOptionValue,
  toGuestlistSlugBase,
} from "@runsheet/validation";

const CODE_PREFIX_LENGTH = 3;
const PREFIX_VOWELS = new Set(["A", "E", "I", "O", "U"]);

const cleanForCodePrefix = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "");

export type OptionDraft = {
  id: string;
  label: string;
  value: string;
};

export type FieldType =
  | "TEXT"
  | "LONG_TEXT"
  | "EMAIL"
  | "PHONE"
  | "NUMBER"
  | "DATE"
  | "SELECT"
  | "MULTI_SELECT"
  | "CHECKBOX";

export const suggestGuestlistSlug = (name: string): string =>
  toGuestlistSlugBase(name);

/** Suggests a 3-char code prefix from a guestlist name. Empty when the name is
 *  blank. Multi-word names and short/acronym names keep their leading letters
 *  (so "VIP Guests" → "VIP", "VIP" → "VIP"); a single longer word favors a
 *  consonant skeleton ("Guests" → "GST", "Crew" → "CRW", "Press" → "PRS").
 *  The field stays editable, so any suggestion can be overridden. */
export const suggestGuestlistCodePrefix = (name: string): string => {
  const cleaned = cleanForCodePrefix(name);
  if (cleaned.length === 0) return "";

  const isMultiWord = name.trim().split(/\s+/).filter(Boolean).length > 1;
  if (isMultiWord || cleaned.length <= CODE_PREFIX_LENGTH) {
    return cleaned.slice(0, CODE_PREFIX_LENGTH).padEnd(CODE_PREFIX_LENGTH, "X");
  }

  const [first, ...rest] = cleaned;
  const restConsonants = rest.filter((char) => !PREFIX_VOWELS.has(char));
  return [first, ...restConsonants, ...rest]
    .slice(0, CODE_PREFIX_LENGTH)
    .join("");
};

export const syncGuestlistCodePrefixFromName = ({
  name,
  currentCodePrefix,
  codePrefixEdited,
}: {
  name: string;
  currentCodePrefix: string;
  codePrefixEdited: boolean;
}): string =>
  codePrefixEdited ? currentCodePrefix : suggestGuestlistCodePrefix(name);

export const createOptionDraft = (
  label: string,
  existingValues: readonly string[],
): OptionDraft => {
  if (label.trim().length === 0) {
    return { id: crypto.randomUUID(), label, value: "" };
  }
  const used = new Set(existingValues);
  const value = generateCustomFieldOptionValue(label, used);
  return { id: crypto.randomUUID(), label, value };
};

const isOptionRecordArray = (
  value: unknown,
): value is { value: string; label: string; sortOrder?: number }[] =>
  Array.isArray(value) &&
  value.every(
    (entry) =>
      typeof entry === "object" &&
      entry !== null &&
      typeof (entry as { value?: unknown }).value === "string" &&
      typeof (entry as { label?: unknown }).label === "string",
  );

export const parseOptionDrafts = (value: unknown): OptionDraft[] => {
  if (!isOptionRecordArray(value)) return [];
  return value.map((option, index) => ({
    id: `${option.value}-${index}`,
    label: option.label,
    value: option.value,
  }));
};

export const serializeOptionDrafts = (
  options: readonly OptionDraft[],
): { value: string; label: string; sortOrder: number }[] =>
  options.reduce<{ value: string; label: string; sortOrder: number }[]>(
    (serialized, option) => {
      const label = option.label.trim();
      if (label.length === 0) return serialized;
      const existingValue = option.value.trim();
      const usedValues = new Set(serialized.map((item) => item.value));
      const value =
        existingValue.length > 0
          ? existingValue
          : generateCustomFieldOptionValue(label, usedValues);
      serialized.push({
        value,
        label,
        sortOrder: serialized.length,
      });
      return serialized;
    },
    [],
  );

export const hasDuplicateOptionLabels = (
  options: readonly OptionDraft[],
): boolean => {
  const labels = new Set<string>();
  for (const option of options) {
    const label = option.label.trim().toLocaleLowerCase();
    if (label.length === 0) continue;
    if (labels.has(label)) return true;
    labels.add(label);
  }
  return false;
};

export const hasUsableSelectOptions = (
  options: readonly OptionDraft[],
): boolean => options.some((option) => option.label.trim().length > 0);

const optionLabelToValueMap = (
  options: readonly { label: string; value: string }[],
): Map<string, string> =>
  new Map(
    options.map((option) => [
      option.label.trim().toLocaleLowerCase(),
      option.value,
    ]),
  );

export const parseFieldDefaultValue = (
  fieldType: FieldType,
  defaultValue: string,
  options: readonly OptionDraft[],
): unknown => {
  const value = defaultValue.trim();
  if (value.length === 0) return null;

  if (fieldType === "NUMBER") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }

  if (fieldType === "CHECKBOX") {
    const normalized = value.toLocaleLowerCase();
    if (["true", "yes", "1"].includes(normalized)) return true;
    if (["false", "no", "0"].includes(normalized)) return false;
    return undefined;
  }

  if (fieldType === "SELECT" || fieldType === "MULTI_SELECT") {
    const serializedOptions = serializeOptionDrafts(options);
    const valuesByLabel = optionLabelToValueMap(serializedOptions);
    const labels =
      fieldType === "SELECT"
        ? [value]
        : value
            .split(",")
            .map((entry) => entry.trim())
            .filter(Boolean);
    const resolved = labels.map((label) =>
      valuesByLabel.get(label.toLocaleLowerCase()),
    );
    if (resolved.some((entry) => entry === undefined)) return undefined;
    return fieldType === "SELECT" ? resolved[0] : resolved;
  }

  return value;
};
