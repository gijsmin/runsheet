import { asc, eq } from "drizzle-orm";
import { useCallback, useMemo, useState } from "react";
import { eventDates } from "@/db/schema";
import { useLocalQuery } from "@/db/use-local-query";
import { kv } from "@/lib/kv";
import type { LocalEvent } from "../event.types";
import {
  type EventDateRow,
  isEventDateToday,
  resolveDefaultEventDateId,
} from "../lib/event-date-context";

const selectedDateKey = (eventId: string) =>
  `runsheet.selectedEventDate.${eventId}`;

export type SelectedEventDateState = {
  dates: readonly EventDateRow[];
  /** Null only while the event has zero dates (or no event is active). */
  selectedDateId: string | null;
  selectedDate: EventDateRow | null;
  /** The selected date is happening now (event-timezone calendar). */
  isToday: boolean;
  setSelectedDateId: (dateId: string) => void;
};

/**
 * The list's event-date context: which of the event's dates check-in columns,
 * counts, and filters are scoped to. An explicit choice persists per event via
 * kv; the default follows today → next upcoming → first. A persisted id that
 * no longer exists (date deleted server-side) falls back to the default.
 */
export const useSelectedEventDate = (
  event: LocalEvent | null,
): SelectedEventDateState => {
  const eventId = event?.id ?? null;
  const timezone = event?.timezone ?? "UTC";

  const datesQuery = useLocalQuery(
    (db) =>
      eventId
        ? db
            .select({
              id: eventDates.id,
              startsAt: eventDates.startsAt,
              endsAt: eventDates.endsAt,
              name: eventDates.name,
            })
            .from(eventDates)
            .where(eq(eventDates.eventId, eventId))
            .orderBy(asc(eventDates.startsAt))
            .all()
        : [],
    [eventId],
    eventId ? [`attendees:${eventId}`] : [],
  );
  const dates = useMemo(() => datesQuery.data ?? [], [datesQuery.data]);

  // Bump to re-read kv after a selection; the stored value is the source of
  // truth so event switches restore each event's own choice.
  const [selectionVersion, setSelectionVersion] = useState(0);
  const selectedDateId = useMemo(() => {
    void selectionVersion;
    if (!eventId || dates.length === 0) return null;
    const stored = kv.get(selectedDateKey(eventId));
    if (stored && dates.some((d) => d.id === stored)) return stored;
    return resolveDefaultEventDateId(dates, timezone, new Date());
  }, [eventId, dates, timezone, selectionVersion]);

  const setSelectedDateId = useCallback(
    (dateId: string) => {
      if (!eventId) return;
      kv.set(selectedDateKey(eventId), dateId);
      setSelectionVersion((version) => version + 1);
    },
    [eventId],
  );

  const selectedDate = dates.find((d) => d.id === selectedDateId) ?? null;
  const isToday =
    selectedDate !== null &&
    isEventDateToday(selectedDate, timezone, new Date());

  return { dates, selectedDateId, selectedDate, isToday, setSelectedDateId };
};
