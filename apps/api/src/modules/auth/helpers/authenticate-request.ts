import type { Repositories } from "@runsheet/database";
import type { FastifyRequest } from "fastify";
import { env } from "@/app/config";
import { toAuthUser } from "@/modules/auth/mapper";
import type { AuthSessionContext, AuthUser } from "@/modules/auth/types";
import { readAccessCookie } from "./cookies";
import { verifyAccessToken } from "./tokens";

export type AuthenticatedRequest = {
  user: AuthUser;
  session: AuthSessionContext;
};

/**
 * Authenticates a request from the `rs_access` cookie: verify the token, then
 * confirm the session is the token's own, unrevoked, and unexpired. Returns
 * `null` when unauthenticated (fail-closed). Shared by the GraphQL context and
 * plain Fastify routes (e.g. the realtime SSE endpoint).
 */
export const authenticateRequest = async (
  repos: Repositories,
  request: FastifyRequest,
): Promise<AuthenticatedRequest | null> => {
  const accessToken = readAccessCookie(request);
  if (!accessToken) return null;

  const payload = await verifyAccessToken(accessToken, env.TOKEN_SECRET);
  if (!payload) return null;

  const session = await repos.authSessions.findById(payload.sessionId);
  if (!session) return null;
  if (session.userId !== payload.userId) return null;
  if (session.revokedAt !== null) return null;
  if (session.expiresAt.getTime() <= Date.now()) return null;

  const user = await repos.users.findById(session.userId);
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
