import type { MutationResolvers } from "@generated/resolvers";
import { formatOrderDisplayCode } from "@runsheet/validation";
import { env } from "@/app/config";
import { ApiError } from "@/core/errors/api-error";
import { recordOrderActivity } from "../activity";
import { buildOrderPortalUrl } from "../helpers/portal-url";
import { requireOrderForMutation } from "../helpers/references";

export const revealOrderPortalLinkResolver: NonNullable<
  MutationResolvers["revealOrderPortalLink"]
> = async (_parent, { orderId }, ctx) => {
  const { order, actorUserId } = await requireOrderForMutation(ctx, {
    orderId,
    requiredKey: "order.portal.manage",
  });
  const accessKey = await ctx.repos.orders.getAccessKeyById(order.id);
  if (!accessKey) {
    throw new ApiError(
      "INVALID_INPUT",
      "This order has no portal link yet — send the order first",
    );
  }

  // Explicit one-time payload: the URL embeds the bearer key and must never
  // land in activity metadata, logs, or any client cache.
  const portalUrl = buildOrderPortalUrl(
    env.externalOrigins[0] ?? "",
    accessKey,
  );

  await ctx.db.transaction(async ({ repos }) => {
    await recordOrderActivity(repos, {
      workspaceId: order.workspaceId,
      eventId: order.eventId,
      actorUserId,
      orderId: order.id,
      orderDisplayCode: formatOrderDisplayCode(order.displayNumber),
      type: "order.portal_link_copied",
    });
  });

  return { portalUrl };
};
