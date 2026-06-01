import { formatAbsoluteDate } from "@/lib/format-date";

const EVENT_SWATCH_CLASSES = [
  "bg-status-purple",
  "bg-brand",
  "bg-status-orange",
  "bg-status-green",
  "bg-status-gray",
] as const;

/** Deterministic Tailwind background-color class for an event derived from its id. */
export const eventSwatchClassName = (eventId: string): string => {
  let hash = 0;
  for (let index = 0; index < eventId.length; index += 1) {
    hash = (hash + eventId.charCodeAt(index) * (index + 1)) % 997;
  }
  return (
    EVENT_SWATCH_CLASSES[hash % EVENT_SWATCH_CLASSES.length] ??
    EVENT_SWATCH_CLASSES[0]
  );
};

/** Returns the formatted label for the earliest date of an event, or an empty string. */
export const formatEventDateLabel = (event: {
  dates?: readonly { startsAt: string | Date }[] | null;
}): string => {
  const firstDate = [...(event.dates ?? [])].sort(
    (left, right) =>
      new Date(left.startsAt).getTime() - new Date(right.startsAt).getTime(),
  )[0];
  if (!firstDate) return "";
  return formatAbsoluteDate(String(firstDate.startsAt));
};
