import type { TranslationKey } from "@runsheet/i18n";
import { coerceAppError } from "@/lib/app-error";

export const mapAssignedItemMutationErrorKey = (
  error: unknown,
): TranslationKey => {
  const appError = coerceAppError(error);
  switch (appError?.code) {
    case "ASSIGNED_ITEM_DATE_REQUIRED":
      return "attendees.items.errors.dateRequired";
    case "ASSIGNED_ITEM_DATE_UNAVAILABLE":
      return "attendees.items.errors.dateUnavailable";
    case "ASSIGNED_ITEM_GUESTLIST_UNAVAILABLE":
      return "attendees.items.errors.guestlistUnavailable";
    case "ASSIGNED_ITEM_INVALID_TRANSITION":
      return "attendees.items.errors.invalidTransition";
    default:
      return "attendees.items.updateError";
  }
};

export const mapChangeGuestlistItemErrorKey = (
  error: unknown,
): TranslationKey | null => {
  const appError = coerceAppError(error);
  if (appError?.code === "ASSIGNED_ITEM_GUESTLIST_UNAVAILABLE") {
    return "attendees.changeGuestlist.itemUnavailable";
  }
  return null;
};
