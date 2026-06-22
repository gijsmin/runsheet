import type { TemplateResolvers } from "@generated/resolvers";
import { loadRequired } from "@/core/graphql/loaders/required";
import { deriveScheduleState } from "@/modules/events/helpers/schedule-state";
import { toEventParent } from "@/modules/events/mapper";

export const templateFieldResolvers: TemplateResolvers = {
  event: async (parent, _args, ctx) => {
    const event = await loadRequired(
      ctx.loaders.eventById.load(parent.eventId),
      "Event could not be resolved",
    );
    const dates = await ctx.loaders.eventDatesByEventId.load(event.id);
    return toEventParent(
      event,
      deriveScheduleState({ status: event.status, dates }),
    );
  },
  referencedByCount: (parent, _args, ctx) =>
    ctx.loaders.templateReferenceCountById.load(parent.id),
};
