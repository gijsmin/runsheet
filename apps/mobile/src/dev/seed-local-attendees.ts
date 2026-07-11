import { getDb } from "@/db/client";
import { emitInvalidation } from "@/db/invalidation";
import { attendees } from "@/db/schema";
import { buildSearchText } from "@/features/attendees/repositories/attendee-row-mappers";
import { newLocalId } from "@/lib/ids";

const FIRST = [
  "Ada",
  "Grace",
  "Alan",
  "Edsger",
  "Barbara",
  "Donald",
  "Radia",
  "Ken",
];
const LAST = [
  "Lovelace",
  "Hopper",
  "Turing",
  "Dijkstra",
  "Liskov",
  "Knuth",
  "Perlman",
  "Thompson",
];

/**
 * Dev-only: seeds a large synthetic attendee set for the active event so
 * list scrolling, search latency, and pull-merge behavior can be measured on
 * a real device with realistic volume. Rows are marked synced with fake
 * server ids — they behave like pulled data and vanish on the next full
 * event refresh.
 */
export const seedLocalAttendees = (args: {
  accountId: string;
  workspaceId: string;
  eventId: string;
  guestlistId: string;
  guestlistName: string;
  count: number;
}): void => {
  if (!__DEV__) return;
  const db = getDb();
  const nowIso = new Date().toISOString();

  db.transaction((tx) => {
    for (let index = 0; index < args.count; index += 1) {
      const first = FIRST[index % FIRST.length] ?? "Test";
      const last = LAST[((index / FIRST.length) % LAST.length) | 0] ?? "User";
      const name = `${first} ${last} ${index + 1}`;
      const email = `seed-${index + 1}@example.com`;
      const serverId = `seed-${newLocalId()}`;
      tx.insert(attendees)
        .values({
          id: serverId,
          serverId,
          accountId: args.accountId,
          workspaceId: args.workspaceId,
          eventId: args.eventId,
          guestlistId: args.guestlistId,
          displayNumber: 100_000 + index,
          displayId: `SEED-${100_000 + index}`,
          name,
          email,
          status: "APPROVED",
          searchText: buildSearchText({
            name,
            email,
            displayId: `SEED-${100_000 + index}`,
            guestlistName: args.guestlistName,
          }),
          syncStatus: "synced",
          serverVersion: 1,
          localUpdatedAt: nowIso,
        })
        .run();
    }
  });
  emitInvalidation(`attendees:${args.eventId}`);
};
