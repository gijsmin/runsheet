import type { GraphQLContext } from "@/core/graphql/context";
import { loadRequired } from "@/core/graphql/loaders/required";
import { type EventParent, toEventParent } from "../mapper";
import { deriveScheduleState } from "./schedule-state";

/**
 * Loads an event through the request DataLoaders and maps it (with derived
 * schedule state) to the GraphQL parent. Throws INTERNAL_SERVER_ERROR when the
 * relation cannot be resolved — for `Type.event` field resolvers whose parent
 * row guarantees the event exists.
 */
export const loadEventParent = async (
  ctx: GraphQLContext,
  eventId: string,
): Promise<EventParent> => {
  const event = await loadRequired(
    ctx.loaders.eventById.load(eventId),
    "Event could not be resolved",
  );
  const dates = await ctx.loaders.eventDatesByEventId.load(event.id);
  return toEventParent(
    event,
    deriveScheduleState({ status: event.status, dates }),
  );
};
