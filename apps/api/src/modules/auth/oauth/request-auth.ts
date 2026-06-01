import type { FastifyRequest } from "fastify";
import type { AppContext } from "@/app/app-context";
import { env } from "@/app/config";
import { readAccessCookie } from "../helpers/cookies";
import { verifyAccessToken } from "../helpers/tokens";
import { toAuthUser } from "../mapper";
import type { AuthSessionContext, AuthUser } from "../types";

export const loadAuthenticatedRequest = async (
  appContext: AppContext,
  request: FastifyRequest,
): Promise<{ user: AuthUser; session: AuthSessionContext } | null> => {
  const accessToken = readAccessCookie(request);
  if (!accessToken) return null;
  const payload = await verifyAccessToken(accessToken, env.TOKEN_SECRET);
  if (!payload) return null;
  const session = await appContext.repos.authSessions.findById(
    payload.sessionId,
  );
  if (!session) return null;
  if (session.userId !== payload.userId) return null;
  if (session.revokedAt !== null) return null;
  if (session.expiresAt.getTime() <= Date.now()) return null;
  const user = await appContext.repos.users.findById(session.userId);
  if (!user) return null;
  return {
    user: toAuthUser(user),
    session: {
      id: session.id,
      userId: session.userId,
      expiresAt: session.expiresAt,
    },
  };
};
