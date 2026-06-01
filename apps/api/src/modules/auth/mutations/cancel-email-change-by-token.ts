import type { MutationResolvers } from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import {
  hashEmailChangeCancelToken,
  isEmailChangeCancelTokenFormat,
} from "../helpers/email-change-cancel-token";
import { logEmailChangeCancelled } from "../helpers/email-change-logging";

const INVALID_LINK_MESSAGE = "This cancel link is invalid or has expired";

const throwInvalidLink = (): never => {
  throw new ApiError("INVALID_INPUT", INVALID_LINK_MESSAGE, {
    path: ["token"],
  });
};

/**
 * Cancels a pending email-change via the link delivered to the OLD email.
 * Public (token-proven). Does NOT touch sessions or cookies — anonymous
 * callers may invoke this from any browser.
 */
export const cancelEmailChangeByTokenResolver: NonNullable<
  MutationResolvers["cancelEmailChangeByToken"]
> = async (_parent, { token }, ctx) => {
  if (!isEmailChangeCancelTokenFormat(token)) {
    throwInvalidLink();
  }

  const cancelTokenHash = hashEmailChangeCancelToken(token);
  const now = new Date();

  const cancelled = await ctx.db.transaction(async ({ repos }) => {
    const row =
      await repos.emailChangeRequests.findByCancelTokenHash(cancelTokenHash);
    if (!row) return null;
    if (row.consumedAt || row.cancelledAt || row.supersededAt) return null;
    if (row.expiresAt.getTime() <= now.getTime()) return null;
    return repos.emailChangeRequests.cancelIfActive({
      id: row.id,
      cancelledAt: now,
    });
  });

  if (!cancelled) return throwInvalidLink();

  logEmailChangeCancelled({
    userId: cancelled.userId,
    cancelledBy: "old_email_link",
  });
  return { success: true };
};
