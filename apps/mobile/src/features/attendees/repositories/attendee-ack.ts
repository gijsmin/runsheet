import { and, eq } from "drizzle-orm";
import type { AppDb } from "@/db/client";
import { attendees, checkIns, guestlists } from "@/db/schema";
import type { SyncAttendeeNode } from "../attendee.types";
import { buildSearchText } from "./attendee-row-mappers";

type Tx = Parameters<Parameters<AppDb["transaction"]>[0]>[0];

/**
 * Applies a mutation acknowledgement to the local row. Server-owned metadata
 * (ids, display number, version, timestamps) always lands; user-editable
 * fields are adopted only when no later local edits remain queued — a queued
 * follow-up edit must never be clobbered by an earlier ack's echo.
 */
export const applyAckNode = (
  tx: Tx,
  localId: string,
  node: SyncAttendeeNode,
  options: { adoptFields: boolean },
): void => {
  const rows = tx
    .select()
    .from(attendees)
    .where(eq(attendees.id, localId))
    .all();
  const row = rows[0];
  if (!row) return;

  const guestlistId = options.adoptFields ? node.guestlist.id : row.guestlistId;
  const name = options.adoptFields ? node.name : row.name;
  const email = options.adoptFields ? node.email : row.email;
  const guestlistRows = tx
    .select({ name: guestlists.name })
    .from(guestlists)
    .where(eq(guestlists.id, guestlistId))
    .all();

  tx.update(attendees)
    .set({
      serverId: node.id,
      displayNumber: node.displayNumber,
      displayId: node.displayId,
      serverVersion: node.version,
      serverUpdatedAt: node.updatedAt,
      serverCreatedAt: node.createdAt,
      ...(options.adoptFields
        ? {
            name: node.name,
            email: node.email,
            guestlistId: node.guestlist.id,
            status: node.status,
            eventDateIdsJson: JSON.stringify(
              node.eventDates.map((date) => date.id),
            ),
          }
        : {}),
      searchText: buildSearchText({
        name,
        email,
        displayId: node.displayId,
        guestlistName: guestlistRows[0]?.name ?? null,
      }),
    })
    .where(eq(attendees.id, localId))
    .run();
};

/**
 * After a CHECK_IN ack (or a success-equivalent conflict), the local pending
 * row for that date becomes the server's confirmed row.
 */
export const adoptServerCheckIn = (
  tx: Tx,
  localId: string,
  eventDateSentinel: string,
  node: SyncAttendeeNode | null,
): void => {
  const serverCheckIn = node?.checkIns.find(
    (checkIn) => (checkIn.eventDate?.id ?? "") === eventDateSentinel,
  );

  const localRows = tx
    .select()
    .from(checkIns)
    .where(
      and(
        eq(checkIns.attendeeId, localId),
        eq(checkIns.eventDateId, eventDateSentinel),
      ),
    )
    .all();
  const localRow = localRows[0];
  if (!localRow) return;

  if (serverCheckIn) {
    tx.delete(checkIns).where(eq(checkIns.id, localRow.id)).run();
    tx.insert(checkIns)
      .values({
        id: serverCheckIn.id,
        attendeeId: localId,
        workspaceId: localRow.workspaceId,
        eventId: localRow.eventId,
        eventDateId: eventDateSentinel,
        checkedInAt: serverCheckIn.checkedInAt,
        checkedInByName: serverCheckIn.checkedInBy
          ? `${serverCheckIn.checkedInBy.firstName ?? ""} ${serverCheckIn.checkedInBy.lastName ?? ""}`.trim() ||
            null
          : localRow.checkedInByName,
        pending: 0,
      })
      .onConflictDoNothing()
      .run();
  } else {
    // No node available (success-equivalent path): confirmed, ids reconcile
    // on the next pull.
    tx.update(checkIns)
      .set({ pending: 0 })
      .where(eq(checkIns.id, localRow.id))
      .run();
  }
};
