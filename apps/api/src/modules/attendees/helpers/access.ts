import type { Attendee, Event } from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";
import type { GraphQLContext } from "@/core/graphql/context";

export type LoadedAttendee = {
  attendee: Attendee;
  event: Event;
};

export type ResolvedAttendee = LoadedAttendee & { workspaceId: string };

/**
 * Loads an attendee with its owning event and asserts the event/workspace
 * ownership chain. Returns null when the attendee or event is missing, the
 * event is soft-deleted, or (unless `includeDeleted`) the attendee is
 * soft-deleted. Workspace context is always derived from the loaded event, never
 * from a client hint.
 */
export const loadAttendee = async (
  ctx: GraphQLContext,
  attendeeId: string,
  options?: { includeDeleted?: boolean },
): Promise<LoadedAttendee | null> => {
  const attendee = await ctx.repos.attendees.findById(attendeeId);
  if (!attendee) return null;
  if (!options?.includeDeleted && attendee.deletedAt !== null) return null;

  const event = await ctx.loaders.eventById.load(attendee.eventId);
  if (!event || event.deletedAt !== null) return null;

  assertAttendeeEventOwnership(attendee, event);
  return { attendee, event };
};

export const assertAttendeeEventOwnership = (
  attendee: Attendee,
  event: Event,
): void => {
  if (
    attendee.eventId !== event.id ||
    attendee.workspaceId !== event.workspaceId
  ) {
    throw new ApiError("INTERNAL_SERVER_ERROR", "Attendee ownership mismatch");
  }
};

/**
 * Mutation-side attendee resolver. Loads the attendee by id, resolves its owning
 * event, and asserts the attendee -> event -> workspace ownership chain, throwing
 * `NOT_FOUND` when the attendee or its event is missing/soft-deleted. The returned
 * `workspaceId` is always derived from the loaded event, never from client input,
 * so callers feed it straight into `requireEventPermission`; a cross-workspace
 * caller is then rejected with `FORBIDDEN` (not `INVALID_INPUT`) by that check.
 *
 * `includeDeleted` keeps a soft-deleted attendee visible for the restore path; the
 * owning event must still be live. Tasks 07 and 08 share this loader so every
 * attendee/sub-record mutation enforces the same chain.
 */
export const requireAttendeeForMutation = async (
  ctx: GraphQLContext,
  attendeeId: string,
  options?: { includeDeleted?: boolean },
): Promise<ResolvedAttendee> => {
  const loaded = await loadAttendee(ctx, attendeeId, options);
  if (!loaded) {
    throw new ApiError("NOT_FOUND", "Attendee not found");
  }
  return { ...loaded, workspaceId: loaded.event.workspaceId };
};
