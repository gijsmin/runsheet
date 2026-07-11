import type { attendees } from "@/db/schema";
import type { SyncAttendeeNode } from "../attendee.types";

type AttendeeRowInsert = typeof attendees.$inferInsert;

/** Normalized lowercase haystack for offline search. */
export const buildSearchText = (parts: {
  name: string;
  email: string | null;
  displayId: string | null;
  guestlistName: string | null;
}): string =>
  [
    parts.name,
    parts.email ?? "",
    parts.displayId ?? "",
    parts.guestlistName ?? "",
  ]
    .join(" ")
    .toLowerCase()
    .trim();

/** Maps a pulled server node onto attendee row values (local id = server id). */
export const serverNodeToRowValues = (
  node: SyncAttendeeNode,
  scope: {
    accountId: string;
    workspaceId: string;
    eventId: string;
    guestlistName: string | null;
    syncGeneration: number;
    nowIso: string;
  },
): AttendeeRowInsert => ({
  id: node.id,
  serverId: node.id,
  accountId: scope.accountId,
  workspaceId: scope.workspaceId,
  eventId: scope.eventId,
  guestlistId: node.guestlist.id,
  displayNumber: node.displayNumber,
  displayId: node.displayId,
  name: node.name,
  email: node.email,
  status: node.status,
  source: node.source,
  eventDateIdsJson: JSON.stringify(node.eventDates.map((date) => date.id)),
  searchText: buildSearchText({
    name: node.name,
    email: node.email,
    displayId: node.displayId,
    guestlistName: scope.guestlistName,
  }),
  syncStatus: "synced",
  deletedRemotely: 0,
  syncGeneration: scope.syncGeneration,
  serverVersion: node.version,
  serverUpdatedAt: node.updatedAt,
  serverCreatedAt: node.createdAt,
  localUpdatedAt: scope.nowIso,
});

/** Sorted-set comparison for event date ids (order carries no meaning). */
export const sameEventDateIds = (
  a: readonly string[],
  b: readonly string[],
): boolean => {
  if (a.length !== b.length) return false;
  const sortedA = [...a].sort();
  const sortedB = [...b].sort();
  return sortedA.every((value, index) => value === sortedB[index]);
};
