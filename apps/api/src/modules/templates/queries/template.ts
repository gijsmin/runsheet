import type { QueryResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { loadVisibleTemplate } from "../helpers/access";
import { toTemplateParent } from "../mapper";

export const templateResolver: NonNullable<QueryResolvers["template"]> = async (
  _parent,
  { id },
  ctx,
) => {
  requireAuth(ctx);
  const loaded = await loadVisibleTemplate(ctx, id);
  if (!loaded) return null;
  await requireEventPermission(ctx, {
    workspaceId: loaded.template.workspaceId,
    eventId: loaded.template.eventId,
    requiredKey: "event.view",
  });
  return toTemplateParent(loaded.template);
};
