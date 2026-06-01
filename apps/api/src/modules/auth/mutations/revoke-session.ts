import type { MutationResolvers } from "@generated/resolvers";
import { logger } from "@runsheet/observability";
import { idSchema } from "@runsheet/validation";
import { ApiError } from "@/core/errors/api-error";
import { requireAuth } from "@/core/graphql/guards";
import { clearAccessCookie, clearRefreshCookie } from "../helpers/cookies";

/** Revokes one caller-owned active session by id and clears cookies when it is the current session. */
export const revokeSessionResolver: NonNullable<
  MutationResolvers["revokeSession"]
> = async (_parent, { sessionId }, ctx) => {
  requireAuth(ctx);
  const parsed = idSchema.safeParse(sessionId);
  if (!parsed.success) {
    logger.info({
      event: "auth.session_revoke_failed",
      actorUserId: ctx.user.id,
      reason: "invalid_input",
      ok: false,
      msg: "auth.session_revoke_failed",
    });
    throw new ApiError("INVALID_INPUT", "sessionId must be a UUID", {
      path: ["sessionId"],
    });
  }

  const row = await ctx.repos.authSessions.revokeByIdForUser({
    id: parsed.data,
    userId: ctx.user.id,
    now: new Date(),
  });
  if (!row) {
    logger.info({
      event: "auth.session_revoke_failed",
      actorUserId: ctx.user.id,
      reason: "not_found",
      ok: false,
      msg: "auth.session_revoke_failed",
    });
    throw new ApiError("NOT_FOUND", "Session not found");
  }

  const signedOutCurrent = row.id === ctx.session.id;
  if (signedOutCurrent) {
    clearAccessCookie(ctx.reply);
    clearRefreshCookie(ctx.reply);
  }

  logger.info({
    event: "auth.session_revoked",
    actorUserId: ctx.user.id,
    isCurrent: signedOutCurrent,
    ok: true,
    msg: "auth.session_revoked",
  });

  return { success: true, signedOutCurrent };
};
