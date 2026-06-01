import type { useTranslation } from "@runsheet/i18n";
import type { ItemRecord } from "@/modules/items/api/use-item-mutations";
import {
  getItemDisplayMetadata,
  type ItemDisplayMetadata,
} from "@/modules/items/lib/item-settings-model";

type Translate = ReturnType<typeof useTranslation>;

/** i18n label for an item category, falling back to OTHER for unknown values. */
export const categoryLabel = (
  category: ItemRecord["category"],
  t: Translate,
): string => {
  switch (category) {
    case "ACCESS":
      return t("items.categories.ACCESS");
    case "VOUCHER":
      return t("items.categories.VOUCHER");
    case "LOGISTICS":
      return t("items.categories.LOGISTICS");
    case "EQUIPMENT":
      return t("items.categories.EQUIPMENT");
    case "MERCH":
      return t("items.categories.MERCH");
    default:
      return t("items.categories.OTHER");
  }
};

/** i18n label for the derived assignment scope of an item. */
export const assignmentScopeLabel = (
  scope: ItemRecord["assignmentScope"],
  t: Translate,
): string => {
  switch (scope) {
    case "ORDERS":
      return t("items.assignmentScopes.ORDERS");
    case "ATTENDEES_AND_ORDERS":
      return t("items.assignmentScopes.ATTENDEES_AND_ORDERS");
    case "OPERATIONAL":
      return t("items.assignmentScopes.OPERATIONAL");
    default:
      return t("items.assignmentScopes.ATTENDEES");
  }
};

/** i18n label for an item's quantity-limit mode, including the formatted count for TOTAL. */
export const limitLabel = (
  mode: ItemRecord["quantityLimitMode"],
  quantityLimit: number | null,
  t: Translate,
): string => {
  if (mode === "PER_DATE") return t("items.quantityLimit.perDate");
  if (mode === "TOTAL" && quantityLimit !== null) {
    return t("items.quantityLimit.total", { count: quantityLimit });
  }
  return t("items.quantityLimit.unlimited");
};

/** Single-line metadata summary used in the items list row (category · scope · limit). */
export const itemMetadataLine = (item: ItemRecord, t: Translate): string => {
  const metadata = getItemDisplayMetadata(item);
  return [
    categoryLabel(item.category, t),
    assignmentScopeLabel(metadata.assignmentKey, t),
    limitLabel(metadata.quantityMode, metadata.quantityLimit, t),
  ].join(" · ");
};

/** i18n label for an item's availability (all dates / single date / count). */
export const availabilityLabel = (
  metadata: ItemDisplayMetadata,
  t: Translate,
): string => {
  if (metadata.availabilityKind === "all_dates") {
    return t("items.appliesTo.allDates");
  }
  if (metadata.availabilityCount === 1) {
    return metadata.availabilityName ?? t("items.appliesTo.specificDates");
  }
  return t("items.appliesTo.specificCount", {
    count: metadata.availabilityCount,
  });
};

/** i18n label for the editor-header quantity summary (per-date / total / no limits). */
export const headerLimitLabel = (
  mode: ItemDisplayMetadata["quantityMode"],
  quantityLimit: number | null,
  t: Translate,
): string => {
  if (mode === "PER_DATE") return t("items.quantityLimit.perDateHeader");
  if (mode === "TOTAL" && quantityLimit !== null) {
    return t("items.quantityLimit.total", { count: quantityLimit });
  }
  return t("items.quantityLimit.noLimits");
};
