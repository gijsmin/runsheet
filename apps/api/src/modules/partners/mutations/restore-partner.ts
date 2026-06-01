import type { MutationResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { recordPartnerRestored } from "../activity";
import { requirePartnerAccess } from "../helpers/access";
import { toPartnerParent } from "../mapper";

/**
 * `restorePartner(partnerId)`: idempotent restore. The only mutation allowed on
 * an archived partner, so it deliberately skips `assertPartnerEditable`.
 */
export const restorePartnerResolver: NonNullable<
  MutationResolvers["restorePartner"]
> = async (_parent, { partnerId }, ctx) => {
  requireAuth(ctx);
  const { partner } = await requirePartnerAccess(
    ctx,
    partnerId,
    "partner.restore",
  );
  if (partner.status === "active") {
    return toPartnerParent(partner);
  }

  const updated = await ctx.db.transaction(async ({ repos }) => {
    const row = await repos.partners.transitionStatus({
      id: partnerId,
      fromStatus: "archived",
      toStatus: "active",
      archivedAt: null,
      updatedByUserId: ctx.user.id,
    });
    if (!row) {
      return (await repos.partners.findById(partnerId)) ?? partner;
    }
    await recordPartnerRestored(repos, {
      workspaceId: partner.workspaceId,
      actorUserId: ctx.user.id,
      partnerId,
      partnerName: row.name,
    });
    return row;
  });

  return toPartnerParent(updated);
};
