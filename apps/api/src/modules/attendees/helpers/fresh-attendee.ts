import { ApiError } from "@/core/errors/api-error";
import type { GraphQLContext } from "@/core/graphql/context";
import { toAttendeeParent } from "../mapper";

/**
 * Re-reads the attendee after a child-table write, for mutations that return it.
 *
 * `repos.attendees.touch` moves the row's `version`, and `AttendeeParent` carries
 * that version through to the response. An offline client rebases its queued
 * edits on the version it gets back, so returning the snapshot loaded *before*
 * the transaction hands it a stale one and manufactures a version conflict on
 * its next update. A browser client refetches and never notices, which is why
 * this went unseen.
 */
export const freshAttendeeParent = async (
  ctx: GraphQLContext,
  attendeeId: string,
): Promise<ReturnType<typeof toAttendeeParent>> => {
  const current = await ctx.repos.attendees.findById(attendeeId);
  if (!current) throw new ApiError("NOT_FOUND", "Attendee not found");
  return toAttendeeParent(current);
};
