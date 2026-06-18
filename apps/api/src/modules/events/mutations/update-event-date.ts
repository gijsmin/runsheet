import type { MutationResolvers } from "@generated/resolvers";
import { updateEventDateInputSchema } from "@runsheet/validation";
import { diffFields } from "@/core/activity/changes";
import { ApiError } from "@/core/errors/api-error";
import { assertFound } from "@/core/errors/assertions";
import { parseInput } from "@/core/errors/validation";
import { recordEventDateUpdated } from "../dates/activity";
import { toGraphQLEventDate } from "../dates/mapper";
import { assertEventEditable, assertEventExists } from "../helpers/assertions";
import { buildEventDatePatch } from "../helpers/patches";
import { requireEventSettingsWritePermission } from "../helpers/permissions";

/** Updates an event date's mutable fields after enforcing half-open window validity and non-overlap. */
export const updateEventDateResolver: NonNullable<
  MutationResolvers["updateEventDate"]
> = async (_parent, { eventDateId, input }, ctx) => {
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

  const parsed = parseInput(updateEventDateInputSchema, input);
  const patch = buildEventDatePatch(parsed);

  const nextStart = patch.startsAt ?? current.startsAt;
  const nextEnd = patch.endsAt ?? current.endsAt;
  if (nextEnd.getTime() <= nextStart.getTime()) {
    throw new ApiError("INVALID_INPUT", "endsAt must be after startsAt", {
      details: {
        startsAt: nextStart.toISOString(),
        endsAt: nextEnd.toISOString(),
      },
    });
  }

  const changes = diffFields(current, patch);
  if (Object.keys(changes).length === 0) {
    return toGraphQLEventDate(current);
  }

  const next = await ctx.db.transaction(async ({ repos }) => {
    if (patch.startsAt !== undefined || patch.endsAt !== undefined) {
      await repos.eventDates.lockEventSchedule(current.eventId);
      const overlap = await repos.eventDates.existsOverlap({
        eventId: current.eventId,
        startsAt: nextStart,
        endsAt: nextEnd,
        excludeId: current.id,
      });
      if (overlap) {
        throw new ApiError("INVALID_INPUT", "Event date overlaps");
      }
    }

    const updated = await repos.eventDates.update(current.id, {
      ...patch,
      updatedBy: access.membership.userId,
    });
    await recordEventDateUpdated(repos, {
      workspaceId: event.workspaceId,
      actorUserId: access.membership.userId,
      eventId: current.eventId,
      eventDateId: current.id,
      changes,
    });
    return updated;
  });

  return toGraphQLEventDate(next);
};
