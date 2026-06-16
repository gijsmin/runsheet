import type { useTranslation } from "@runsheet/i18n";
import { coerceAppError, getSafeAppErrorMessageKey } from "@/lib/app-error";

type Translate = ReturnType<typeof useTranslation>;

/**
 * Reads the conflicting item names from an `ATTENDEE_DATE_HAS_ASSIGNED_ITEMS`
 * error's exposed `details.conflicts` (`{ itemName, itemId, ... }[]`). Falls back
 * to the item id when a name is absent; dedupes; returns `[]` when unparseable.
 */
const readConflictItemNames = (
  details: Record<string, unknown> | undefined,
): string[] => {
  const conflicts = details?.conflicts;
  if (!Array.isArray(conflicts)) return [];
  const names: string[] = [];
  for (const entry of conflicts) {
    if (typeof entry !== "object" || entry === null) continue;
    const record = entry as Record<string, unknown>;
    const name =
      typeof record.itemName === "string" && record.itemName.length > 0
        ? record.itemName
        : typeof record.itemId === "string"
          ? record.itemId
          : null;
    if (name) names.push(name);
  }
  return [...new Set(names)];
};

/**
 * Builds the toast message for a failed attending-dates edit. The backend blocks
 * removing a date that still has active assigned items
 * (`ATTENDEE_DATE_HAS_ASSIGNED_ITEMS`) and exposes the conflicting items — surface
 * their names so the operator knows what to remove first. Anything else maps to a
 * safe generic message.
 */
export const buildAttendeeDatesErrorMessage = (
  error: unknown,
  t: Translate,
): string => {
  const appError = coerceAppError(error);
  if (appError?.code === "ATTENDEE_DATE_HAS_ASSIGNED_ITEMS") {
    const names = readConflictItemNames(appError.details);
    return names.length > 0
      ? t("attendees.detail.dates.conflictWithItems", {
          items: names.join(", "),
        })
      : t("attendees.detail.dates.conflict");
  }
  // Multi-date events require ≥1 date; the backend rejects an empty set with
  // INVALID_INPUT on the `eventDateIds` path.
  if (
    appError?.code === "INVALID_INPUT" &&
    (appError.path?.includes("eventDateIds") ?? false)
  ) {
    return t("attendees.detail.dates.atLeastOne");
  }
  return t(getSafeAppErrorMessageKey(appError));
};
