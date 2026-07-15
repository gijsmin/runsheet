import { asc, eq } from "drizzle-orm";
import { eventDates, guestlists } from "@/db/schema";
import { useLocalQuery } from "@/db/use-local-query";
import type { StoredCustomField } from "../attendee.types";
import type { EventDateRow } from "./use-attendee-detail";

export type GuestlistSummary = {
  id: string;
  name: string;
  /** Server-set hex, or null to fall back to the deterministic palette. */
  color: string | null;
  customFields: readonly StoredCustomField[];
};

const parseCustomFields = (json: string): StoredCustomField[] => {
  try {
    return JSON.parse(json) as StoredCustomField[];
  } catch {
    return [];
  }
};

/** Guestlists (with field definitions) of an event, for filters and forms. */
export const useEventGuestlists = (
  eventId: string | null,
): readonly GuestlistSummary[] => {
  const query = useLocalQuery(
    // Definitions parse inside the query so the JSON work happens once per
    // invalidation, not on every render of the subscribing screen.
    (db): GuestlistSummary[] =>
      eventId
        ? db
            .select({
              id: guestlists.id,
              name: guestlists.name,
              color: guestlists.color,
              customFieldsJson: guestlists.customFieldsJson,
            })
            .from(guestlists)
            .where(eq(guestlists.eventId, eventId))
            .orderBy(asc(guestlists.sortOrder))
            .all()
            .map((row) => ({
              id: row.id,
              name: row.name,
              color: row.color,
              customFields: parseCustomFields(row.customFieldsJson),
            }))
        : [],
    [eventId],
    eventId ? [`attendees:${eventId}`, `events:${eventId}`] : [],
  );
  return query.data ?? [];
};

/** The event's dates, oldest first. */
export const useEventDates = (
  eventId: string | null,
): readonly EventDateRow[] => {
  const query = useLocalQuery(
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
    eventId ? [`events:${eventId}`] : [],
  );
  return query.data ?? [];
};
