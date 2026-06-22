import type { Event, Template } from "@runsheet/database";
import { assertFound } from "@/core/errors/assertions";
import type { GraphQLContext } from "@/core/graphql/context";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";

export type LoadedTemplate = {
  template: Template;
  event: Event;
};

/** Loads a template and its visible event after verifying ownership alignment. */
export const loadVisibleTemplate = async (
  ctx: GraphQLContext,
  templateId: string,
): Promise<LoadedTemplate | null> => {
  const template = ctx.loaders
    ? await ctx.loaders.templateById.load(templateId)
    : await ctx.repos.templates.findById(templateId);
  if (!template || template.deletedAt !== null) return null;

  const event = ctx.loaders
    ? await ctx.loaders.eventById.load(template.eventId)
    : await ctx.repos.events.findById(template.eventId);
  if (
    !event ||
    event.deletedAt !== null ||
    event.workspaceId !== template.workspaceId
  ) {
    return null;
  }
  return { template, event };
};

const requireTemplateAccess = async (
  ctx: GraphQLContext,
  templateId: string,
  requiredKey: string,
): Promise<LoadedTemplate> => {
  const loaded = await loadVisibleTemplate(ctx, templateId);
  assertFound(loaded, "Template not found");
  await requireEventPermission(ctx, {
    workspaceId: loaded.template.workspaceId,
    eventId: loaded.template.eventId,
    requiredKey,
  });
  return loaded;
};

/** Requires event permission and editable event state for a template. */
export const requireEditableTemplateAccess = async (
  ctx: GraphQLContext,
  templateId: string,
  requiredKey: string,
): Promise<LoadedTemplate> => {
  const loaded = await requireTemplateAccess(ctx, templateId, requiredKey);
  assertEventEditable(loaded.event);
  return loaded;
};
