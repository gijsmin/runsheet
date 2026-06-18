import type { MutationResolvers } from "@generated/resolvers";
import { createEventDateInputSchema } from "@runsheet/validation";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { recordEventDateCreated } from "../dates/activity";
import { toGraphQLEventDate } from "../dates/mapper";
import { assertEventEditable, assertEventExists } from "../helpers/assertions";
import { requireEventSettingsWritePermission } from "../helpers/permissions";

/** Creates an event date inside a half-open `[startsAt, endsAt)` window, rejecting overlaps. */
export const createEventDateResolver: NonNullable<
  MutationResolvers["createEventDate"]
> = async (_parent, { eventId, input }, ctx) => {
  const event = await ctx.repos.events.findById(eventId);
  // Authorize before the editability check so non-members can't probe archived state.
  assertEventExists(event);

  const access = await requireEventSettingsWritePermission(ctx, {
    workspaceId: event.workspaceId,
    eventId,
    writePermission: "event.update",
  });

  assertEventEditable(event);

  const parsed = parseInput(createEventDateInputSchema, input);

  const name = parsed.name ?? null;
  const isShowDay = parsed.isShowDay ?? false;

  const created = await ctx.db.transaction(async ({ repos }) => {
    await repos.eventDates.lockEventSchedule(eventId);
    const overlap = await repos.eventDates.existsOverlap({
      eventId,
      startsAt: parsed.startsAt,
      endsAt: parsed.endsAt,
    });
    if (overlap) {
      throw new ApiError("INVALID_INPUT", "Event date overlaps");
    }

    const row = await repos.eventDates.create({
      workspaceId: event.workspaceId,
      eventId,
      startsAt: parsed.startsAt,
      endsAt: parsed.endsAt,
      name,
      isShowDay,
      createdBy: access.membership.userId,
      updatedBy: access.membership.userId,
    });
    await recordEventDateCreated(repos, {
      workspaceId: event.workspaceId,
      actorUserId: access.membership.userId,
      eventId,
      eventDateId: row.id,
      startsAt: row.startsAt,
      endsAt: row.endsAt,
      name: row.name,
      isShowDay: row.isShowDay,
    });
    return row;
  });

  return toGraphQLEventDate(created);
};
