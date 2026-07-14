import { eq } from "drizzle-orm";
import type { AppDb } from "@/db/client";
import { events } from "@/db/schema";
import { parsePermissions } from "@/features/events/repositories/event-repository";

/**
 * The server throws on `Attendee.assignedItems` for a viewer holding neither of
 * these — it does not return an empty list — so this decides whether a request
 * may select the field at all. `item.assign` implies read: you cannot assign
 * what you cannot see.
 */
export const canReadItems = (permissions: readonly string[]): boolean =>
  permissions.includes("item.view") || permissions.includes("item.assign");

/** Same question, answered from the event's last-synced permissions. */
export const eventCanReadItems = (db: AppDb, eventId: string): boolean => {
  const rows = db
    .select({ permissionsJson: events.permissionsJson })
    .from(events)
    .where(eq(events.id, eventId))
    .all();
  // No cached permissions: don't ask. The response simply omits the field, the
  // local rows are left alone, and the next pull fills them in — where asking
  // and being refused would fail the whole send.
  return canReadItems(parsePermissions(rows[0]?.permissionsJson ?? "[]"));
};
