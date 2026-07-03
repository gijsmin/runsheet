import type { TemplateResolvers } from "@generated/resolvers";
import { loadRequired } from "@/core/graphql/loaders/required";
import { loadEventParent } from "@/modules/events/helpers/event-parent";

export const templateFieldResolvers: TemplateResolvers = {
  event: (parent, _args, ctx) => loadEventParent(ctx, parent.eventId),
  referencedByCount: (parent, _args, ctx) =>
    ctx.loaders.templateReferenceCountById.load(parent.id),
  // `content`/`styleConfiguration` are omitted from list-path parents (the list
  // repo reads skip those heavy jsonb columns). Hydrate lazily via the by-id
  // loader — batched, and only when the query actually selects the field.
  content: (parent, _args, ctx) =>
    parent.content !== undefined
      ? parent.content
      : loadRequired(
          ctx.loaders.templateById.load(parent.id),
          "Template content could not be resolved",
        ).then((template) => template.content),
  styleConfiguration: async (parent, _args, ctx) => {
    if (parent.styleConfiguration !== undefined)
      return parent.styleConfiguration;
    const template = await ctx.loaders.templateById.load(parent.id);
    return template?.styleConfiguration ?? null;
  },
};
