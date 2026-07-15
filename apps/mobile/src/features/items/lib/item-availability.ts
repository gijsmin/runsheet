import type { CatalogItem } from "../item.types";

export type ItemAvailability =
  | { assignable: true; requiresDate: boolean; dateIds: readonly string[] }
  | { assignable: false; reason: string };

/**
 * Whether an item can be assigned to this attendee, mirroring the server's
 * eligibility rules so the sheet never offers a choice the API will reject —
 * and, when it can't, saying why rather than hiding the row.
 *
 * A quantity limit is deliberately *not* checked: the column exists but the
 * server never enforces it on assign, and inventing a client-side ceiling would
 * block work the API would happily accept.
 */
export const itemAvailability = (
  item: CatalogItem,
  attendee: { guestlistId: string | null; eventDateIds: readonly string[] },
): ItemAvailability => {
  // No target guestlists means every guestlist — the server's rule, not a bug.
  if (
    item.guestlistIds.length > 0 &&
    (attendee.guestlistId === null ||
      !item.guestlistIds.includes(attendee.guestlistId))
  ) {
    return {
      assignable: false,
      reason: "Not available for this guestlist",
    };
  }

  if (item.appliesToMode === "NOT_DATE_SPECIFIC") {
    return { assignable: true, requiresDate: false, dateIds: [] };
  }

  // A dated item must land on a date the item allows AND the attendee attends.
  const usable = item.dateIds.filter((dateId) =>
    attendee.eventDateIds.includes(dateId),
  );
  if (usable.length === 0) {
    return {
      assignable: false,
      reason: "Not available on this attendee's dates",
    };
  }
  return { assignable: true, requiresDate: true, dateIds: usable };
};

/**
 * Default date for a new assignment: the eligible date whose window covers
 * "now" — the date the door operator is working — falling back to the first
 * eligible date (before the event, after it, or when today isn't eligible).
 */
export const defaultAssignDateId = (
  eligibleDateIds: readonly string[],
  dates: readonly { id: string; startsAt: string; endsAt: string }[],
  now: Date,
): string | null => {
  const current = dates.find(
    (date) =>
      eligibleDateIds.includes(date.id) &&
      new Date(date.startsAt) <= now &&
      now <= new Date(date.endsAt),
  );
  return current?.id ?? eligibleDateIds[0] ?? null;
};
