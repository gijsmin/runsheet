import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";
import {
  type FieldType,
  parseOptionDrafts,
} from "@/modules/guestlists/lib/guestlist-form";
import type { Translate } from "./types";

/** Human-readable label for a custom field type. */
export const fieldTypeLabel = (type: FieldType, t: Translate): string => {
  switch (type) {
    case "TEXT":
      return t("guestlists.types.TEXT");
    case "LONG_TEXT":
      return t("guestlists.types.LONG_TEXT");
    case "EMAIL":
      return t("guestlists.types.EMAIL");
    case "PHONE":
      return t("guestlists.types.PHONE");
    case "NUMBER":
      return t("guestlists.types.NUMBER");
    case "DATE":
      return t("guestlists.types.DATE");
    case "SELECT":
      return t("guestlists.types.SELECT");
    case "MULTI_SELECT":
      return t("guestlists.types.MULTI_SELECT");
    case "CHECKBOX":
      return t("guestlists.types.CHECKBOX");
  }
};

/** Number of configured select options for compact field-list badges. */
export const customFieldOptionCount = (field: CustomFieldRecord): number =>
  parseOptionDrafts(field.options).length;

/** Placeholder copy for the default-value input, varies by field type. */
export const defaultValuePlaceholder = (
  type: FieldType,
  t: Translate,
): string => {
  if (type === "CHECKBOX") return t("guestlists.placeholders.checkboxDefault");
  if (type === "SELECT") return t("guestlists.placeholders.selectDefault");
  if (type === "MULTI_SELECT") {
    return t("guestlists.placeholders.multiSelectDefault");
  }
  return t("guestlists.placeholders.defaultValue");
};
