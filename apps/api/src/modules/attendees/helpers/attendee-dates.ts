import type { EventDate } from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";

/** Stable event-date order: `(starts_at, name, id)` with `id` as final tie-breaker. */
export const compareEventDates = (a: EventDate, b: EventDate): number => {
  const byStart = a.startsAt.getTime() - b.startsAt.getTime();
  if (byStart !== 0) return byStart;
  const aName = a.name ?? "";
  const bName = b.name ?? "";
  if (aName !== bName) return aName < bName ? -1 : 1;
  if (a.id !== b.id) return a.id < b.id ? -1 : 1;
  return 0;
};

/**
 * Resolves the final set of event-date ids for an attendee on create/edit.
 * Dedupes input, rejects any id outside the event's dates, and applies the
 * per-event count rule: `0` dates → `[]`; exactly `1` date → auto-assign that
 * date (an omitted or empty input is equivalent); `2+` dates → require at least
 * one selected id. Returns a stable-sorted `(starts_at, name, id)` array so
 * callers can treat dates as an unordered set with deterministic output.
 *
 * Create and edit share this resolution. The only edit-specific rule —
 * `eventDateIds` omitted means "leave dates unchanged" — is handled by the
 * resolver before calling this helper (it is only called when dates are being set).
 */
export const resolveAttendeeEventDateIds = (args: {
  eventDates: readonly EventDate[];
  inputEventDateIds: readonly string[] | undefined;
}): string[] => {
  const orderedIds = [...args.eventDates]
    .sort(compareEventDates)
    .map((date) => date.id);
  const validIds = new Set(orderedIds);

  const requested = new Set(args.inputEventDateIds ?? []);
  for (const id of requested) {
    if (!validIds.has(id)) {
      throw new ApiError(
        "INVALID_INPUT",
        "Event date is not valid for this event",
        { path: ["eventDateIds"] },
      );
    }
  }

  // Zero-date events: there is nothing to assign.
  if (orderedIds.length === 0) return [];

  // Single-date events: auto-assign the only date regardless of input.
  if (orderedIds.length === 1) return orderedIds.slice(0, 1);

  // Multi-date events: at least one selected date is required.
  if (requested.size === 0) {
    throw new ApiError(
      "INVALID_INPUT",
      "Select at least one event date for this attendee",
      { path: ["eventDateIds"] },
    );
  }

  return orderedIds.filter((id) => requested.has(id));
};

/** Returns `ids` in canonical `(starts_at, name, id)` order, restricted to the event's dates. */
export const orderEventDateIds = (
  eventDates: readonly EventDate[],
  ids: readonly string[],
): string[] => {
  const idSet = new Set(ids);
  return [...eventDates]
    .sort(compareEventDates)
    .map((date) => date.id)
    .filter((id) => idSet.has(id));
};

/** True when two id collections hold the same ids, ignoring order and duplicates. */
export const sameEventDateIdSet = (
  a: readonly string[],
  b: readonly string[],
): boolean => {
  const setA = new Set(a);
  const setB = new Set(b);
  if (setA.size !== setB.size) return false;
  for (const id of setA) {
    if (!setB.has(id)) return false;
  }
  return true;
};

/** Ids present in `current` but not in `next` — the removed dates, deduped. */
export const removedEventDateIds = (
  current: readonly string[],
  next: readonly string[],
): string[] => {
  const nextSet = new Set(next);
  return [...new Set(current)].filter((id) => !nextSet.has(id));
};
