import { formatEventDate } from "@/modules/events/lib/event-display";

type AssignedItemEventDate = {
  name?: string | null;
  startsAt: string;
} | null;

/**
 * Secondary line for an assigned-item row: the event-date name when present,
 * else the formatted date in the event timezone, else null (item carries no
 * date scope). Issuing/check-in metadata is never surfaced here (spec 0029
 * assign/remove only).
 */
export const formatAssignedItemDate = (
  eventDate: AssignedItemEventDate,
  timezone: string,
): string | null => {
  if (!eventDate) return null;
  const name = eventDate.name?.trim();
  if (name) return name;
  return formatEventDate(new Date(eventDate.startsAt), timezone);
};

type EventDateOption = {
  id: string;
  name?: string | null;
  startsAt: string;
};

/**
 * Maps the event's dates to the assign-item picker's `{ id, label }` options,
 * reusing the same name-or-formatted-date rule as the assigned-item row line.
 */
export const mapEventDateOptions = (
  dates: readonly EventDateOption[],
  timezone: string,
): { id: string; label: string }[] =>
  dates.map((date) => ({
    id: date.id,
    label:
      date.name?.trim() || formatEventDate(new Date(date.startsAt), timezone),
  }));
