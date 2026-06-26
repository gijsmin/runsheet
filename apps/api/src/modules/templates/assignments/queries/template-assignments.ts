import type { QueryResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { assertEventExists } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { fromGqlTemplateType } from "../../helpers/graphql-enums";
import { toTemplateAssignmentParent } from "../mapper";

export const templateAssignmentsResolver: NonNullable<
  QueryResolvers["templateAssignments"]
> = async (_parent, { eventId, templateType }, ctx) => {
  requireAuth(ctx);
  const event = await ctx.repos.events.findById(eventId);
  assertEventExists(event);
  await requireEventPermission(ctx, {
    workspaceId: event.workspaceId,
    eventId,
    requiredKey: "event.templates.manage",
  });

  const rows = await ctx.repos.templateAssignments.listAssignmentsForEventType({
    workspaceId: event.workspaceId,
    eventId,
    templateType: fromGqlTemplateType(templateType),
  });
  return rows.map(toTemplateAssignmentParent);
};
