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

const usageKey = (itemId: string, dateId: string | null): string =>
  `${itemId}:${dateId ?? ""}`;

/** Remaining units for one (item, date) scope; null means unlimited. */
export const remainingForDate = (
  item: CatalogItem,
  dateId: string | null,
  usedByItemDate: ReadonlyMap<string, number>,
): number | null => {
  if (item.quantityLimitMode === "UNLIMITED") return null;
  if (item.quantityLimitMode === "TOTAL") {
    if (item.quantityLimit === null) return null;
    let used = 0;
    for (const [key, count] of usedByItemDate) {
      if (key.startsWith(`${item.id}:`)) used += count;
    }
    return Math.max(0, item.quantityLimit - used);
  }
  // PER_DATE: an explicit per-date override, else the item-wide limit.
  const limit =
    item.dateLimits.find((entry) => entry.eventDateId === (dateId ?? ""))
      ?.limit ??
    item.quantityLimit ??
    null;
  if (limit === null) return null;
  return Math.max(
    0,
    limit - (usedByItemDate.get(usageKey(item.id, dateId)) ?? 0),
  );
};

export type AddItemRowState =
  | {
      kind: "selectable";
      requiresDate: boolean;
      eligibleDateIds: readonly string[];
      /** Remaining units for the chosen scope; null = unlimited (no subtitle). */
      available: number | null;
      /** Units this attendee already holds (any state that still counts). */
      currentlyAssigned: number;
    }
  | { kind: "noneAvailable" }
  | { kind: "notEligible"; reason: string };

/**
 * One add-sheet row's state. Availability is informational parity with the
 * catalog's limits: the server does not enforce limits on assign, but the
 * sheet mirrors them so operators don't hand out more than the event planned
 * — a row only disables once every eligible scope is exhausted.
 */
export const addItemRowModel = (
  item: CatalogItem,
  attendee: { guestlistId: string | null; eventDateIds: readonly string[] },
  usedByItemDate: ReadonlyMap<string, number>,
  attendeeUnitsByItem: ReadonlyMap<string, number>,
  chosenDateId: string | null,
): AddItemRowState => {
  const availability = itemAvailability(item, attendee);
  if (!availability.assignable) {
    return { kind: "notEligible", reason: availability.reason };
  }
  const currentlyAssigned = attendeeUnitsByItem.get(item.id) ?? 0;

  if (!availability.requiresDate) {
    const available = remainingForDate(item, null, usedByItemDate);
    if (available === 0) return { kind: "noneAvailable" };
    return {
      kind: "selectable",
      requiresDate: false,
      eligibleDateIds: [],
      available,
      currentlyAssigned,
    };
  }

  const remainingByDate = availability.dateIds.map((dateId) =>
    remainingForDate(item, dateId, usedByItemDate),
  );
  const allExhausted = remainingByDate.every((count) => count === 0);
  if (allExhausted) return { kind: "noneAvailable" };
  const chosen =
    chosenDateId && availability.dateIds.includes(chosenDateId)
      ? chosenDateId
      : (availability.dateIds[0] ?? null);
  return {
    kind: "selectable",
    requiresDate: true,
    eligibleDateIds: availability.dateIds,
    available: remainingForDate(item, chosen, usedByItemDate),
    currentlyAssigned,
  };
};

export type AddItemSheetSection = "available" | "eventWide" | "alreadyAssigned";

export type AddItemSheetRow =
  | {
      kind: "selectable";
      section: AddItemSheetSection;
      item: CatalogItem;
      /** The scope a draft for this row applies to (null = event-wide). */
      eventDateId: string | null;
      /** Remaining units for the scope; null = unlimited (plain "Available"). */
      available: number | null;
      /** Attendee's units already on this exact scope. */
      assignedOnScope: number;
      /** Attendee's units of this item anywhere — drives "Already assigned". */
      assignedTotal: number;
      /** Stepper ceiling for new units on this scope. */
      maxAdd: number;
    }
  | { kind: "unavailable"; item: CatalogItem; reason: string };

const MAX_ADD = 250;

/**
 * Classifies the catalog for one assigning date. Everything the operator can
 * act on lands in a selectable section — including items held on other dates
 * ("Already assigned", so adding more is one stepper, not a hunt) — and
 * everything else says why it is out of reach rather than hiding.
 */
export const addItemSheetRows = (
  catalog: readonly CatalogItem[],
  attendee: { guestlistId: string | null; eventDateIds: readonly string[] },
  chosenDateId: string | null,
  usedByItemDate: ReadonlyMap<string, number>,
  attendeeUnitsByItemDate: ReadonlyMap<string, number>,
  dateLabel: (id: string) => string,
): readonly AddItemSheetRow[] =>
  catalog.map((item) => {
    const availability = itemAvailability(item, attendee);
    if (!availability.assignable) {
      return { kind: "unavailable", item, reason: availability.reason };
    }

    const scopeUnits = (dateId: string | null): number =>
      attendeeUnitsByItemDate.get(usageKey(item.id, dateId)) ?? 0;

    if (!availability.requiresDate) {
      const available = remainingForDate(item, null, usedByItemDate);
      const assignedOnScope = scopeUnits(null);
      if (available === 0 && assignedOnScope === 0) {
        return { kind: "unavailable", item, reason: "None available" };
      }
      return {
        kind: "selectable",
        section: assignedOnScope > 0 ? "alreadyAssigned" : "eventWide",
        item,
        eventDateId: null,
        available,
        assignedOnScope,
        assignedTotal: assignedOnScope,
        maxAdd: available === null ? MAX_ADD : Math.min(available, MAX_ADD),
      };
    }

    if (chosenDateId === null || !availability.dateIds.includes(chosenDateId)) {
      const labels = availability.dateIds.map(dateLabel).join(", ");
      return {
        kind: "unavailable",
        item,
        reason: `Only available for ${labels}`,
      };
    }

    const assignedTotal = availability.dateIds.reduce(
      (sum, dateId) => sum + scopeUnits(dateId),
      0,
    );
    const available = remainingForDate(item, chosenDateId, usedByItemDate);
    if (available === 0 && assignedTotal === 0) {
      return { kind: "unavailable", item, reason: "None available" };
    }
    return {
      kind: "selectable",
      section: assignedTotal > 0 ? "alreadyAssigned" : "available",
      item,
      eventDateId: chosenDateId,
      available,
      assignedOnScope: scopeUnits(chosenDateId),
      assignedTotal,
      maxAdd: available === null ? MAX_ADD : Math.min(available, MAX_ADD),
    };
  });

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
