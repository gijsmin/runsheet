import type { TranslationKey } from "@runsheet/i18n";

/**
 * Maps assigned-item counts to plural-safe i18n keys, mirroring
 * `remarkCountLabel`. Two distinct counts disambiguate the long-standing "32"
 * ambiguity: `items` = distinct item *types* (parent groups), `units` = total
 * assigned copies. Pure (takes no `t`) so the singular/plural selection is
 * unit-testable without an i18n provider:
 *   items: 1 → "1 item",  n → "{n} items"
 *   units: 1 → "1 unit",  n → "{n} units"
 */
export const itemsCountLabel = (
  count: number,
): { key: TranslationKey; params: { count: number } } =>
  count === 1
    ? { key: "attendees.detail.page.itemsCount", params: { count } }
    : { key: "attendees.detail.page.itemsCountPlural", params: { count } };

export const unitsCountLabel = (
  count: number,
): { key: TranslationKey; params: { count: number } } =>
  count === 1
    ? { key: "attendees.detail.page.unitsCount", params: { count } }
    : { key: "attendees.detail.page.unitsCountPlural", params: { count } };
