import type { MutationResolvers } from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import { assertFound } from "@/core/errors/assertions";
import { recordEventDateRemoved } from "../dates/activity";
import { assertEventEditable, assertEventExists } from "../helpers/assertions";
import { requireEventSettingsWritePermission } from "../helpers/permissions";

/** Removes an event date and serializes active-event last-date checks with sibling schedule mutations. */
export const removeEventDateResolver: NonNullable<
  MutationResolvers["removeEventDate"]
> = async (_parent, { eventDateId }, ctx) => {
  const current = await ctx.repos.eventDates.findById(eventDateId);
  assertFound(current, "Event date not found");

  const event = await ctx.repos.events.findById(current.eventId);
  // Authorize before the editability check so non-members can't probe archived state.
  assertEventExists(event);

  const access = await requireEventSettingsWritePermission(ctx, {
    workspaceId: event.workspaceId,
    eventId: event.id,
    writePermission: "event.update",
  });

  assertEventEditable(event);

  await ctx.db.transaction(async ({ repos }) => {
    await repos.eventDates.lockEventSchedule(current.eventId);
    if (event.status === "active") {
      const count = await repos.eventDates.countForEvent(current.eventId);
      if (count <= 1) {
        throw new ApiError(
          "INVALID_INPUT",
          "Active event must keep at least one date",
        );
      }
    }
    const [itemReferences, attendeeReferences] = await Promise.all([
      repos.itemDates.listReferencesForEventDateIds({
        eventDateIds: [current.id],
      }),
      repos.attendeeDates.listReferencesForEventDateIds({
        eventDateIds: [current.id],
      }),
    ]);
    if (itemReferences.length > 0 || attendeeReferences.length > 0) {
      // Report both categories at once so the operator does not fix item
      // references only to immediately hit an attendee reference error.
      throw new ApiError(
        "INVALID_INPUT",
        "Event date is referenced by items and/or attendees",
        {
          path: ["eventDateId"],
          exposeDetails: true,
          details: {
            itemIds: itemReferences.map((reference) => reference.itemId),
            attendeeIds: attendeeReferences.map(
              (reference) => reference.attendeeId,
            ),
          },
        },
      );
    }
    await repos.eventDates.remove(current.id);
    await recordEventDateRemoved(repos, {
      workspaceId: event.workspaceId,
      actorUserId: access.membership.userId,
      eventId: current.eventId,
      eventDateId: current.id,
    });
  });

  return current.id;
};
