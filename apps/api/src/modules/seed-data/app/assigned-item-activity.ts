import { randomUUID } from "node:crypto";
import type { AssignedItem, Repositories } from "@runsheet/database";
import {
  recordAssignedItemApproved,
  recordAssignedItemCreated,
  recordAssignedItemDeclined,
  recordAssignedItemRestored,
  recordAssignedItemRevoked,
} from "@/modules/attendees/activity";

/**
 * Seeds a coherent assigned-item activity feed for one demo attendee using the
 * real recorder functions (never raw activity inserts), so the Activity tab is
 * populated on a fresh seed and exercises grouping + every status verb.
 *
 * Narrative, derived from the attendee's seeded rows: each item/date group is
 * recorded as one grouped `created` operation (shared group id → the per-unit
 * rows collapse to a single "added/assigned N×" row), then the transition that
 * matches the row's seeded status is recorded as its own operation. A revoked
 * group additionally records a `restored` event to demo "… to pending review".
 *
 * The seeded rows are date-less (`event_date_id` is null), so `event_date_label`
 * is always null here; the timezone-aware label path is covered by the live
 * mutations and tests.
 */
export const seedAssignedItemActivityDemo = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    eventId: string;
    actorUserId: string;
    rows: readonly AssignedItem[];
  },
): Promise<void> => {
  if (args.rows.length === 0) return;

  const items = await repos.items.findByIds({
    ids: [...new Set(args.rows.map((row) => row.itemId))],
  });
  const itemNameById = new Map(items.map((item) => [item.id, item.name]));

  const base = (row: AssignedItem, groupId: string) => ({
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorUserId: args.actorUserId,
    attendeeId: row.attendeeId,
    assignedItemId: row.id,
    itemId: row.itemId,
    itemName: itemNameById.get(row.itemId) ?? "",
    eventDateId: row.eventDateId,
    eventDateLabel: null,
    groupId,
  });

  for (const group of groupRows(args.rows)) {
    // One grouped `created` operation for the whole group.
    const createdGroupId = randomUUID();
    for (const row of group) {
      await recordAssignedItemCreated(repos, {
        ...base(row, createdGroupId),
        status: row.status,
      });
    }

    // The transition that matches each present status, as its own operation.
    const approved = group.find((row) => row.status === "approved");
    if (approved) {
      await recordAssignedItemApproved(repos, base(approved, randomUUID()));
    }
    const declined = group.find((row) => row.status === "declined");
    if (declined) {
      await recordAssignedItemDeclined(repos, base(declined, randomUUID()));
    }
    const revoked = group.find((row) => row.status === "revoked");
    if (revoked) {
      await recordAssignedItemRevoked(repos, base(revoked, randomUUID()));
      await recordAssignedItemRestored(repos, base(revoked, randomUUID()));
    }
  }
};

/** Groups rows by item + date (the frontend grouping key minus group id). */
const groupRows = (rows: readonly AssignedItem[]): AssignedItem[][] => {
  const groups = new Map<string, AssignedItem[]>();
  for (const row of rows) {
    const key = `${row.itemId}::${row.eventDateId ?? ""}`;
    const group = groups.get(key);
    if (group) group.push(row);
    else groups.set(key, [row]);
  }
  return [...groups.values()];
};
