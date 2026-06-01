import type { MutationResolvers } from "@generated/resolvers";
import { logger } from "@runsheet/observability";
import { requireAuth } from "@/core/graphql/guards";

/** Revokes every active session for the caller except the current one. */
export const revokeAllOtherSessionsResolver: NonNullable<
  MutationResolvers["revokeAllOtherSessions"]
> = async (_parent, _args, ctx) => {
  requireAuth(ctx);
  let revokedCount: number;
  try {
    revokedCount = await ctx.repos.authSessions.revokeAllForUserExceptSession({
      userId: ctx.user.id,
      sessionId: ctx.session.id,
      now: new Date(),
    });
  } catch (err) {
    logger.info({
      event: "auth.sessions_revoke_others_failed",
      actorUserId: ctx.user.id,
      reason: "repository_error",
      ok: false,
      msg: "auth.sessions_revoke_others_failed",
    });
    throw err;
  }

  logger.info({
    event: "auth.sessions_revoked_others",
    actorUserId: ctx.user.id,
    revokedCount,
    ok: true,
    msg: "auth.sessions_revoked_others",
  });

  return { revokedCount };
};
