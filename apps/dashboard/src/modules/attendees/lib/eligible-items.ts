type EligibilityCandidate = {
  status: string;
  assignmentScope: string;
};

type GuestlistTargetCandidate = {
  targetGuestlists: readonly { id: string }[];
};

type DateScopedCandidate = {
  appliesToMode?: string;
  dates?: readonly { id: string }[];
};

/**
 * UX pre-filter for the attendee assign-item picker: keep only ACTIVE
 * (non-archived/deleted) items whose assignment scope includes attendees. The
 * server stays authoritative on scope/targeting (spec 0029 §Implementation
 * Notes); this only trims the picker so operators see plausible options.
 */
export const isAttendeeAssignableItem = (item: EligibilityCandidate): boolean =>
  item.status === "ACTIVE" &&
  (item.assignmentScope === "ATTENDEES" ||
    item.assignmentScope === "ATTENDEES_AND_ORDERS");

export const isItemAvailableForGuestlist = (
  item: GuestlistTargetCandidate,
  guestlistId: string,
): boolean =>
  item.targetGuestlists.length === 0 ||
  item.targetGuestlists.some((guestlist) => guestlist.id === guestlistId);

/**
 * Date-availability gate for the attendee's selected dates. A non-date-specific
 * item is always available; a `SPECIFIC_DATES` item is available only when one of
 * its dates is in the selection. An empty selection hides date-specific items
 * (the operator must pick dates first); the server stays authoritative.
 */
export const isItemAvailableForEventDates = (
  item: DateScopedCandidate,
  selectedEventDateIds: readonly string[],
): boolean => {
  if (item.appliesToMode !== "SPECIFIC_DATES") return true;
  if (selectedEventDateIds.length === 0) return false;
  const selected = new Set(selectedEventDateIds);
  return (item.dates ?? []).some((date) => selected.has(date.id));
};

export const filterAttendeeAssignableItems = <
  TItem extends EligibilityCandidate &
    GuestlistTargetCandidate &
    DateScopedCandidate,
>(
  items: readonly TItem[],
  guestlistId: string,
  selectedEventDateIds?: readonly string[],
): TItem[] =>
  items.filter(
    (item) =>
      isAttendeeAssignableItem(item) &&
      isItemAvailableForGuestlist(item, guestlistId) &&
      (selectedEventDateIds === undefined ||
        isItemAvailableForEventDates(item, selectedEventDateIds)),
  );
