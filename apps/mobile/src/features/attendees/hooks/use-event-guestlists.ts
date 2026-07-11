import { eq } from "drizzle-orm";
import { useLocalQuery } from "@/db/use-local-query";
import { guestlists } from "@/db/schema";

export type GuestlistSummary = { id: string; name: string };

/** Guestlists of the active event for filter chips and forms. */
export const useEventGuestlists = (
  eventId: string | null,
): readonly GuestlistSummary[] => {
  const query = useLocalQuery(
    (db) =>
      eventId
        ? db
            .select({ id: guestlists.id, name: guestlists.name })
            .from(guestlists)
            .where(eq(guestlists.eventId, eventId))
            .all()
        : [],
    [eventId],
    eventId ? [`attendees:${eventId}`] : [],
  );
  return query.data ?? [];
};
