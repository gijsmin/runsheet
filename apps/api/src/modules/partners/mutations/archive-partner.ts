import type { MutationResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { recordPartnerArchived } from "../activity";
import { requirePartnerAccess } from "../helpers/access";
import { toPartnerParent } from "../mapper";

/** `archivePartner(partnerId)`: idempotent archive; no duplicate activity. */
export const archivePartnerResolver: NonNullable<
  MutationResolvers["archivePartner"]
> = async (_parent, { partnerId }, ctx) => {
  requireAuth(ctx);
  const { partner } = await requirePartnerAccess(
    ctx,
    partnerId,
    "partner.archive",
  );
  if (partner.status === "archived") {
    return toPartnerParent(partner);
  }

  const updated = await ctx.db.transaction(async ({ repos }) => {
    const row = await repos.partners.transitionStatus({
      id: partnerId,
      fromStatus: "active",
      toStatus: "archived",
      archivedAt: new Date(),
      updatedByUserId: ctx.user.id,
    });
    if (!row) {
      return (await repos.partners.findById(partnerId)) ?? partner;
    }
    await recordPartnerArchived(repos, {
      workspaceId: partner.workspaceId,
      actorUserId: ctx.user.id,
      partnerId,
      partnerName: row.name,
    });
    return row;
  });

  return toPartnerParent(updated);
};
