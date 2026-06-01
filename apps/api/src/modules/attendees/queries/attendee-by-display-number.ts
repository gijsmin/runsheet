import type { QueryResolvers } from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import { requireAuth } from "@/core/graphql/guards";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { assertAttendeeEventOwnership } from "../helpers/access";
import { toAttendeeParent } from "../mapper";

/**
 * Resolves an attendee by `(eventId, displayNumber)` to back rendered display-ID
 * search. The rendered prefix may be stale (an attendee that moved guestlists),
 * so resolution matches the number only; the prefix is never used here. Returns
 * null for missing/soft-deleted rows; workspace context comes from the event.
 */
export const attendeeByDisplayNumberResolver: NonNullable<
  QueryResolvers["attendeeByDisplayNumber"]
> = async (_parent, { eventId, displayNumber }, ctx) => {
  requireAuth(ctx);

  if (!Number.isInteger(displayNumber) || displayNumber <= 0) {
    throw new ApiError("INVALID_INPUT", "Invalid display number");
  }

  const event = await ctx.loaders.eventById.load(eventId);
  if (!event || event.deletedAt !== null) return null;

  await requireEventPermission(ctx, {
    workspaceId: event.workspaceId,
    eventId: event.id,
    requiredKey: "attendee.view",
  });

  const attendee = await ctx.repos.attendees.findByEventAndDisplayNumber({
    eventId: event.id,
    displayNumber,
  });
  if (!attendee || attendee.deletedAt !== null) return null;

  assertAttendeeEventOwnership(attendee, event);
  return toAttendeeParent(attendee);
};
