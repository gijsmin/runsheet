import type { MutationResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { toAuthUser } from "@/modules/auth/mapper";
import { toUser } from "@/modules/users/mapper";
import { logEmailChangeCancelled } from "../helpers/email-change-logging";

/** Cancels the active pending email-change for the signed-in user. */
export const cancelEmailChangeResolver: NonNullable<
  MutationResolvers["cancelEmailChange"]
> = async (_parent, _args, ctx) => {
  requireAuth(ctx);
  const now = new Date();
  let cancelled = false;

  await ctx.db.transaction(async ({ repos }) => {
    const active = await repos.emailChangeRequests.findActiveByUserId(
      ctx.user.id,
    );
    if (!active) return;
    const result = await repos.emailChangeRequests.cancelIfActive({
      id: active.id,
      cancelledAt: now,
    });
    if (result) cancelled = true;
  });

  if (cancelled) {
    logEmailChangeCancelled({ userId: ctx.user.id, cancelledBy: "user" });
  }

  const refreshed = await ctx.repos.users.findById(ctx.user.id);
  if (!refreshed) {
    throw new Error("user vanished mid-cancel");
  }
  return { user: toUser(toAuthUser(refreshed)) };
};
