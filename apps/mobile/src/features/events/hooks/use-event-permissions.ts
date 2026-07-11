import { eq } from "drizzle-orm";
import { useLocalQuery } from "@/db/use-local-query";
import { events } from "@/db/schema";

/**
 * The viewer's cached event-scoped permission keys (last synchronized state).
 * Controls offline UI availability only — the server remains authoritative.
 */
export const useEventPermissions = (
  eventId: string | null,
): readonly string[] => {
  const query = useLocalQuery(
    (db) => {
      if (!eventId) return "[]";
      const rows = db
        .select({ permissionsJson: events.permissionsJson })
        .from(events)
        .where(eq(events.id, eventId))
        .all();
      return rows[0]?.permissionsJson ?? "[]";
    },
    [eventId],
    eventId ? [`events:${eventId}`] : [],
  );
  try {
    return JSON.parse(query.data ?? "[]") as string[];
  } catch {
    return [];
  }
};
