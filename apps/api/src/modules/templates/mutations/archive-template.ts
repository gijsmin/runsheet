import type { MutationResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { recordTemplateArchived } from "../activity";
import { requireEditableTemplateAccess } from "../helpers/access";
import { toTemplateParent } from "../mapper";

export const archiveTemplateResolver: NonNullable<
  MutationResolvers["archiveTemplate"]
> = async (_parent, { templateId }, ctx) => {
  requireAuth(ctx);
  const { template } = await requireEditableTemplateAccess(
    ctx,
    templateId,
    "event.templates.manage",
  );
  // Archive is allowed while referenced; existing references stay valid.
  if (template.status === "archived") {
    return toTemplateParent(template);
  }

  const updated = await ctx.db.transaction(async ({ repos }) => {
    const row = await repos.templates.setStatus({
      id: templateId,
      status: "archived",
      archivedAt: new Date(),
      updatedBy: ctx.user.id,
    });
    await recordTemplateArchived(repos, {
      workspaceId: template.workspaceId,
      eventId: template.eventId,
      actorUserId: ctx.user.id,
      templateId,
      templateName: row.name,
    });
    return row;
  });

  return toTemplateParent(updated);
};
