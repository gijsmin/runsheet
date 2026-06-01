import type { MutationResolvers } from "@generated/resolvers";
import { logger } from "@runsheet/observability";
import { ApiError } from "@/core/errors/api-error";
import { toAuthUser } from "@/modules/auth/mapper";
import { toUser } from "@/modules/users/mapper";
import { normalizeEmail } from "../helpers/email";
import {
  hashEmailVerificationToken,
  isEmailVerificationTokenFormat,
} from "../helpers/email-verification-token";

const INVALID_VERIFICATION_LINK_MESSAGE =
  "This verification link is invalid or has expired";

/** Consumes a valid email-verification token and marks that user's current email verified. */
export const verifyEmailResolver: NonNullable<
  MutationResolvers["verifyEmail"]
> = async (_parent, { token }, ctx) => {
  if (!isEmailVerificationTokenFormat(token)) {
    throwInvalidLink();
  }

  const tokenHash = hashEmailVerificationToken(token);
  const row = await ctx.repos.emailVerifications.findByTokenHash(tokenHash);
  if (!row) return throwInvalidLink();
  if (row.consumedAt || row.supersededAt) return throwInvalidLink();

  const now = new Date();
  if (row.expiresAt.getTime() <= now.getTime()) {
    return throwInvalidLink();
  }

  const result = await ctx.db.transaction(async ({ repos }) => {
    const user = await repos.users.lockById(row.userId);
    if (!user) return throwInvalidLink();
    if (normalizeEmail(user.email) !== row.emailAtRequestTime) {
      return throwInvalidLink();
    }

    const consumed = await repos.emailVerifications.consumeIfActive({
      id: row.id,
      consumedAt: now,
    });
    if (!consumed) return throwInvalidLink();

    const verifiedUser =
      user.emailVerifiedAt === null
        ? await repos.users.markEmailVerifiedIfNull({
            userId: consumed.userId,
            verifiedAt: consumed.consumedAt ?? now,
          })
        : user;
    if (!verifiedUser) return throwInvalidLink();

    return { consumed, user: verifiedUser };
  });

  logger.info({
    event: "auth.email_verified",
    userId: result.user.id,
    verifiedAt: result.user.emailVerifiedAt ?? result.consumed.consumedAt,
    timeToVerifySeconds: Math.max(
      0,
      Math.floor(
        ((result.consumed.consumedAt ?? now).getTime() -
          result.consumed.createdAt.getTime()) /
          1000,
      ),
    ),
    msg: "auth.email_verified",
  });

  return {
    success: true,
    user:
      ctx.user?.id === result.user.id ? toUser(toAuthUser(result.user)) : null,
  };
};

const throwInvalidLink = (): never => {
  throw new ApiError("INVALID_INPUT", INVALID_VERIFICATION_LINK_MESSAGE, {
    path: ["token"],
  });
};
