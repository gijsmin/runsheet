import type { CreateEventFormState, CreateEventReadiness } from "./types";

/** Derives the first create-event step that still needs attention. */
export const getCreateEventReadiness = (
  state: CreateEventFormState,
): CreateEventReadiness => {
  const hasName = state.name.trim().length > 0;
  const hasDates = state.dates.length > 0;
  const hasGuestlists = state.guestlists.length > 0;
  const hasShowDay = state.dates.some((date) => date.isShowDay);
  const hasBlockingDateError = state.dates.some(hasDateError);

  if (!hasName && !hasDates && !hasGuestlists) return "empty";
  if (hasBlockingDateError) return "validation";
  if (hasName && !hasShowDay) return "basics";
  if (hasName && hasShowDay && !hasGuestlists) return "dates";
  if (hasName && hasShowDay && hasGuestlists && state.items.length === 0) {
    return "ready";
  }
  if (hasName && hasShowDay && hasGuestlists && state.items.length > 0) {
    return "items";
  }
  return "basics";
};

const hasDateError = (date: {
  startsAt: Date | null;
  endsAt: Date | null;
}): boolean => {
  if (!date.startsAt || !date.endsAt) return true;
  return date.endsAt.getTime() <= date.startsAt.getTime();
};
