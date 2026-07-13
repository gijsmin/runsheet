import type {
  AssignedItemStatus,
  Attendee,
  Repositories,
} from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";
import { recordAttendeeDatesUpdated } from "../activity";
import {
  orderEventDateIds,
  removedEventDateIds,
  resolveAttendeeEventDateIds,
  sameEventDateIdSet,
} from "../helpers/attendee-dates";

const ACTIVE_ASSIGNED_ITEM_STATUSES: ReadonlySet<AssignedItemStatus> = new Set([
  "pending",
  "approved",
]);

/** Replaces selected event dates and records the change in the caller's transaction. */
export const applyAttendeeDateChange = async (args: {
  repos: Repositories;
  attendee: Attendee;
  workspaceId: string;
  eventId: string;
  inputEventDateIds: readonly string[] | undefined;
  actorUserId: string;
}): Promise<void> => {
  const eventDates = await args.repos.eventDates.listForEvent(args.eventId);
  const target = resolveAttendeeEventDateIds({
    eventDates,
    inputEventDateIds: args.inputEventDateIds,
  });
  const currentIds = (
    await args.repos.attendeeDates.listByAttendeeIds({
      attendeeIds: [args.attendee.id],
    })
  ).map((link) => link.eventDateId);
  if (sameEventDateIdSet(currentIds, target)) return;

  const removed = removedEventDateIds(currentIds, target);
  if (removed.length > 0) {
    await assertNoAssignedItemsOnRemovedDates(
      args.repos,
      args.attendee.id,
      removed,
    );
  }

  await args.repos.attendeeDates.replaceForAttendee({
    workspaceId: args.workspaceId,
    attendeeId: args.attendee.id,
    eventDateIds: target,
  });
  await args.repos.attendees.touch(args.attendee.id, {
    updatedBy: args.actorUserId,
  });
  await recordAttendeeDatesUpdated(args.repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorUserId: args.actorUserId,
    attendeeId: args.attendee.id,
    fromEventDateIds: orderEventDateIds(eventDates, currentIds),
    toEventDateIds: target,
  });
};

const assertNoAssignedItemsOnRemovedDates = async (
  repos: Repositories,
  attendeeId: string,
  removed: readonly string[],
): Promise<void> => {
  const removedSet = new Set(removed);
  const assigned = await repos.assignedItems.listByAttendeeIds({
    attendeeIds: [attendeeId],
  });
  const conflicts = assigned.filter(
    (row) =>
      row.eventDateId !== null &&
      removedSet.has(row.eventDateId) &&
      ACTIVE_ASSIGNED_ITEM_STATUSES.has(row.status),
  );
  if (conflicts.length === 0) return;

  const items = await repos.items.findByIds({
    ids: [...new Set(conflicts.map((row) => row.itemId))],
  });
  const itemNameById = new Map(items.map((item) => [item.id, item.name]));
  throw new ApiError(
    "ATTENDEE_DATE_HAS_ASSIGNED_ITEMS",
    "Remove the assigned items for these dates before removing the dates",
    {
      path: ["eventDateIds"],
      exposeDetails: true,
      details: {
        conflicts: conflicts.map((row) => ({
          eventDateId: row.eventDateId,
          assignedItemId: row.id,
          itemId: row.itemId,
          itemName: itemNameById.get(row.itemId) ?? null,
        })),
      },
    },
  );
};
