import type { ActiveFileReference, File } from "@runsheet/database";
import type { GraphQLContext } from "@/core/graphql/context";
import { requireAuth } from "@/core/graphql/guards";

export const isUploadedVisibleFile = (
  file: File | null,
): file is File & { status: "uploaded"; deletedAt: null } =>
  !!file && file.status === "uploaded" && file.deletedAt === null;

export const canViewLinkedFile = async (
  ctx: GraphQLContext,
  references: ActiveFileReference[],
  file: File,
): Promise<boolean> => {
  requireAuth(ctx);
  for (const reference of references) {
    if (reference.targetType === "workspace") {
      const permissions = await ctx.loaders.workspacePermissions.load({
        userId: ctx.user.id,
        workspaceId: reference.targetId,
      });
      if (permissions.has("workspace.view")) return true;
    }

    if (reference.targetType === "event") {
      const permissions = await ctx.loaders.eventPermissions.load({
        userId: ctx.user.id,
        eventId: reference.targetId,
      });
      if (permissions.has("event.view")) return true;
    }

    if (reference.targetType === "user" && file.userId === ctx.user.id) {
      return true;
    }
  }

  return false;
};

export const canViewTemplateMediaFile = async (
  ctx: GraphQLContext,
  file: File,
): Promise<boolean> => {
  requireAuth(ctx);
  if (file.kind !== "template_media" || !file.eventId) return false;
  const permissions = await ctx.loaders.eventPermissions.load({
    userId: ctx.user.id,
    eventId: file.eventId,
  });
  return permissions.has("event.view");
};
