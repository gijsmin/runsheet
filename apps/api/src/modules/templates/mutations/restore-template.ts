import type { MutationResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { recordTemplateRestored } from "../activity";
import { requireEditableTemplateAccess } from "../helpers/access";
import { toTemplateParent } from "../mapper";

export const restoreTemplateResolver: NonNullable<
  MutationResolvers["restoreTemplate"]
> = async (_parent, { templateId }, ctx) => {
  requireAuth(ctx);
  const { template } = await requireEditableTemplateAccess(
    ctx,
    templateId,
    "event.templates.manage",
  );
  if (template.status === "active") {
    return toTemplateParent(template);
  }

  const updated = await ctx.db.transaction(async ({ repos }) => {
    const row = await repos.templates.setStatus({
      id: templateId,
      status: "active",
      archivedAt: null,
      updatedBy: ctx.user.id,
    });
    await recordTemplateRestored(repos, {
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
