import type { MutationResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { recomputeOverLimit } from "@/modules/billing/entitlements";
import { recordGuestlistArchived } from "../activity";
import { requireEditableGuestlistAccess } from "../helpers/access";
import { toGuestlistParent } from "../mapper";

export const archiveGuestlistResolver: NonNullable<
  MutationResolvers["archiveGuestlist"]
> = async (_parent, { guestlistId }, ctx) => {
  requireAuth(ctx);
  const { guestlist } = await requireEditableGuestlistAccess(
    ctx,
    guestlistId,
    "guestlist.archive",
  );
  if (guestlist.status === "archived") {
    return toGuestlistParent(guestlist);
  }

  const updated = await ctx.db.transaction(async ({ repos }) => {
    const row = await repos.guestlists.setStatus({
      id: guestlistId,
      status: "archived",
      archivedAt: new Date(),
      updatedByUserId: ctx.user.id,
    });
    await recordGuestlistArchived(repos, {
      workspaceId: guestlist.workspaceId,
      eventId: guestlist.eventId,
      actorUserId: ctx.user.id,
      guestlistId,
      guestlistName: row.name,
    });
    await recomputeOverLimit(repos, guestlist.workspaceId);
    return row;
  });

  return toGuestlistParent(updated);
};
