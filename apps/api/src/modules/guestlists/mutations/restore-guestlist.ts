import type { MutationResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import {
  assertPlanLimitAllowed,
  canCreateGuestlist,
  recomputeOverLimit,
} from "@/modules/billing/entitlements";
import { recordGuestlistRestored } from "../activity";
import { requireEditableGuestlistAccess } from "../helpers/access";
import { toGuestlistParent } from "../mapper";

export const restoreGuestlistResolver: NonNullable<
  MutationResolvers["restoreGuestlist"]
> = async (_parent, { guestlistId }, ctx) => {
  requireAuth(ctx);
  const { guestlist } = await requireEditableGuestlistAccess(
    ctx,
    guestlistId,
    "guestlist.restore",
  );
  if (guestlist.status === "active") {
    return toGuestlistParent(guestlist);
  }

  const updated = await ctx.db.transaction(async ({ repos }) => {
    await repos.guestlists.lockEventGuestlists(guestlist.eventId);
    assertPlanLimitAllowed(await canCreateGuestlist(repos, guestlist.eventId), {
      workspaceId: guestlist.workspaceId,
    });
    const row = await repos.guestlists.setStatus({
      id: guestlistId,
      status: "active",
      archivedAt: null,
      updatedByUserId: ctx.user.id,
    });
    await recordGuestlistRestored(repos, {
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
