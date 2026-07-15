import { z } from "@runsheet/validation";
import { env } from "@/app/config";
import { ACCESS_TOKEN_TTL_SECONDS } from "../constants";
import { signAccessToken } from "./tokens";

/**
 * Token payload returned by the mobile login and refresh endpoints. The native
 * app stores the whole object in SecureStore; timestamps are ISO-8601 so the
 * client can schedule proactive refreshes without parsing JWTs.
 */
export const mobileSessionResponseSchema = z
  .object({
    userId: z.string(),
    accessToken: z.string(),
    accessTokenExpiresAt: z.string(),
    refreshToken: z.string(),
    refreshTokenExpiresAt: z.string(),
    sessionId: z.string(),
  })
  .strict();

export type MobileSessionResponse = z.infer<typeof mobileSessionResponseSchema>;

/** Signs a fresh access token and shapes the JSON session payload for a mobile client. */
export const buildMobileSessionResponse = async (args: {
  userId: string;
  sessionId: string;
  refreshToken: string;
  refreshExpiresAt: Date;
}): Promise<MobileSessionResponse> => {
  const { token: accessToken, expiresAt: accessExpiresAt } =
    await signAccessToken({
      userId: args.userId,
      sessionId: args.sessionId,
      secret: env.TOKEN_SECRET,
      ttlSeconds: ACCESS_TOKEN_TTL_SECONDS,
    });
  return {
    userId: args.userId,
    accessToken,
    accessTokenExpiresAt: accessExpiresAt.toISOString(),
    refreshToken: args.refreshToken,
    refreshTokenExpiresAt: args.refreshExpiresAt.toISOString(),
    sessionId: args.sessionId,
  };
};
