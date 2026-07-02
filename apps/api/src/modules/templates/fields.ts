import type { TemplateResolvers } from "@generated/resolvers";
import { loadEventParent } from "@/modules/events/helpers/event-parent";

export const templateFieldResolvers: TemplateResolvers = {
  event: (parent, _args, ctx) => loadEventParent(ctx, parent.eventId),
  referencedByCount: (parent, _args, ctx) =>
    ctx.loaders.templateReferenceCountById.load(parent.id),
};
