import type { TranslationKey } from "@runsheet/i18n";

/**
 * Maps a remark count to its i18n key + interpolation params for the Remarks
 * section header. Pure (takes no `t`) so the none/singular/plural selection is
 * unit-testable without an i18n provider:
 *   0 → "No remarks", 1 → "1 remark", n → "{n} remarks".
 */
export const remarkCountLabel = (
  count: number,
): { key: TranslationKey; params: { count: number } } => {
  if (count <= 0)
    return { key: "attendees.remarks.countNone", params: { count: 0 } };
  if (count === 1) return { key: "attendees.remarks.count", params: { count } };
  return { key: "attendees.remarks.countPlural", params: { count } };
};
