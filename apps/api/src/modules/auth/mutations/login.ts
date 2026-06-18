import type { MutationResolvers } from "@generated/resolvers";
import { loginInputSchema } from "@runsheet/validation";
import { env } from "@/app/config";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { ACCESS_TOKEN_TTL_SECONDS } from "../constants";
import {
  setAccessCookie,
  setCsrfCookie,
  setRefreshCookie,
} from "../helpers/cookies";
import { normalizeEmail } from "../helpers/email";
import { verifyPassword } from "../helpers/password";
import { issueSession } from "../helpers/sessions";
import { generateCsrfToken, signAccessToken } from "../helpers/tokens";

/** Authenticates an existing user and starts a session by setting access and refresh cookies. */
export const loginResolver: NonNullable<MutationResolvers["login"]> = async (
  _parent,
  { input },
  ctx,
) => {
  const parsed = parseInput(loginInputSchema, input);
  const email = normalizeEmail(parsed.email);

  const result =
    await ctx.repos.authIdentities.findPasswordIdentityByEmail(email);
  if (!result?.identity.passwordHash) {
    throw new ApiError("INVALID_CREDENTIALS", "Invalid email or password");
  }
  const ok = await verifyPassword(
    result.identity.passwordHash,
    parsed.password,
  );
  if (!ok) {
    throw new ApiError("INVALID_CREDENTIALS", "Invalid email or password");
  }

  // Email verification is required to sign in. The check runs only after a
  // correct password so it never reveals account existence to anonymous callers.
  if (result.user.emailVerifiedAt === null) {
    throw new ApiError(
      "EMAIL_NOT_VERIFIED",
      "Verify your email address to sign in",
    );
  }

  const {
    raw: refreshRaw,
    expiresAt: refreshExpiresAt,
    sessionId,
  } = await ctx.db.transaction(async ({ repos }) =>
    issueSession(repos, result.user.id, ctx.request),
  );

  const { token: accessToken, expiresAt: accessExpiresAt } =
    await signAccessToken({
      userId: result.user.id,
      sessionId,
      secret: env.TOKEN_SECRET,
      ttlSeconds: ACCESS_TOKEN_TTL_SECONDS,
    });
  setAccessCookie(ctx.reply, accessToken, accessExpiresAt);
  setCsrfCookie(ctx.reply, generateCsrfToken());
  setRefreshCookie(ctx.reply, refreshRaw, refreshExpiresAt);

  return { success: true };
};
