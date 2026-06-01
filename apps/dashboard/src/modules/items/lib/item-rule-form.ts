import type {
  ItemAssignmentScope,
  ItemDateScope,
  ItemGuestlistScope,
  PerDateLimitEntry,
} from "@/modules/items/components/types";

/** Re-export for callers that prefer the suffixed name used in the plan. */
export type ItemAssignmentScopeEnum = ItemAssignmentScope;
export type DateScope = ItemDateScope;
export type GuestlistScope = ItemGuestlistScope;

/** Map the API enum to a pair of UI booleans (one per assignment surface). */
export const assignmentFlagsFromScope = (
  scope: ItemAssignmentScopeEnum,
): { attendees: boolean; orders: boolean } => {
  switch (scope) {
    case "ATTENDEES":
      return { attendees: true, orders: false };
    case "ORDERS":
      return { attendees: false, orders: true };
    case "ATTENDEES_AND_ORDERS":
      return { attendees: true, orders: true };
    case "OPERATIONAL":
      return { attendees: false, orders: false };
  }
};

/** Inverse of `assignmentFlagsFromScope`: combine UI booleans into the API enum. */
export const scopeFromAssignmentFlags = (flags: {
  attendees: boolean;
  orders: boolean;
}): ItemAssignmentScopeEnum => {
  if (flags.attendees && flags.orders) return "ATTENDEES_AND_ORDERS";
  if (flags.attendees) return "ATTENDEES";
  if (flags.orders) return "ORDERS";
  return "OPERATIONAL";
};

/** Junction-driven date scope: empty `item.dates` means "all dates". */
export const dateScopeFromItem = (
  itemDates: ReadonlyArray<{ id: string }>,
): { scope: DateScope; selectedDateIds: string[] } => {
  if (itemDates.length === 0) {
    return { scope: "all", selectedDateIds: [] };
  }
  return {
    scope: "selected",
    selectedDateIds: itemDates.map((date) => date.id),
  };
};

/** Junction-driven guestlist scope: empty `item.targetGuestlists` means "all guestlists". */
export const guestlistScopeFromItem = (
  targets: ReadonlyArray<{ id: string }>,
): { scope: GuestlistScope; selectedGuestlistIds: string[] } => {
  if (targets.length === 0) {
    return { scope: "all", selectedGuestlistIds: [] };
  }
  return {
    scope: "selected",
    selectedGuestlistIds: targets.map((guestlist) => guestlist.id),
  };
};

/**
 * Pack UI date state into the API payload. `dateScope === "all"` emits an
 * empty array AND a matching `appliesToMode` so the server's items-mutation
 * cross-check passes.
 */
export const dateInputFromScope = (
  scope: DateScope,
  selectedDateIds: string[],
): {
  eventDateIds: string[];
  appliesToMode: "NOT_DATE_SPECIFIC" | "SPECIFIC_DATES";
} => {
  if (scope === "all") {
    return { eventDateIds: [], appliesToMode: "NOT_DATE_SPECIFIC" };
  }
  return {
    eventDateIds: [...selectedDateIds],
    appliesToMode: "SPECIFIC_DATES",
  };
};

/**
 * Pack UI guestlist state into the API payload. Non-attendee items always
 * submit `[]` so the section's hidden state stays consistent with the wire
 * shape.
 */
export const guestlistInputFromScope = (
  scope: GuestlistScope,
  selectedGuestlistIds: string[],
  assignableToAttendees: boolean,
): { guestlistIds: string[] } => {
  if (!assignableToAttendees) return { guestlistIds: [] };
  if (scope === "all") return { guestlistIds: [] };
  return { guestlistIds: [...selectedGuestlistIds] };
};

export type PerDateRow = {
  eventDateId: string;
  weekday: string;
  date: string;
  /** empty string = no explicit limit (no row); 0 in the input is invalid */
  inputValue: string;
};

type EventDateLike = {
  id: string;
  weekday?: string | undefined;
  date: string;
};

/**
 * Compute the per-date rows the Limits table should render.
 *
 * Order follows `eventDates` so the UI stays stable as the user toggles dates;
 * the user-entered `perDateLimits` map only contributes the input value.
 * Limits `<= 0` are rendered as blank inputs so the user can clear a row by
 * typing `0`.
 */
export const effectivePerDateRows = ({
  dateScope,
  selectedDateIds,
  eventDates,
  perDateLimits,
}: {
  dateScope: DateScope;
  selectedDateIds: string[];
  eventDates: ReadonlyArray<EventDateLike>;
  perDateLimits: ReadonlyArray<PerDateLimitEntry>;
}): PerDateRow[] => {
  const selected = new Set(selectedDateIds);
  const limitsById = new Map<string, number>(
    perDateLimits.map((entry) => [entry.eventDateId, entry.limit]),
  );
  const inScope = (id: string): boolean =>
    dateScope === "all" || selected.has(id);
  return eventDates
    .filter((date) => inScope(date.id))
    .map((date) => {
      const limit = limitsById.get(date.id);
      const inputValue = limit !== undefined && limit > 0 ? String(limit) : "";
      return {
        eventDateId: date.id,
        weekday: date.weekday ?? "",
        date: date.date,
        inputValue,
      };
    });
};
