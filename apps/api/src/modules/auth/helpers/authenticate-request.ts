import { trace } from "@opentelemetry/api";
import type { Repositories } from "@runsheet/database";
import type { FastifyRequest } from "fastify";
import { env } from "@/app/config";
import { toAuthUser } from "@/modules/auth/mapper";
import type { AuthSessionContext, AuthUser } from "@/modules/auth/types";
import { readAccessCookie } from "./cookies";
import { verifyAccessToken } from "./tokens";

const tracer = trace.getTracer("@runsheet/api/auth");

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
  // Span at a stable boundary: its DB lookups (auth_sessions, users) nest under it,
  // so a trace reads request → auth.session → db.query. `auth.result` is safe
  // (ok|missing|denied); never the user email/name/token.
  return tracer.startActiveSpan("auth.session", async (span) => {
    try {
      const accessToken = readAccessCookie(request);
      if (!accessToken) {
        span.setAttribute("auth.result", "missing");
        return null;
      }

      const payload = await verifyAccessToken(accessToken, env.TOKEN_SECRET);
      if (!payload) {
        span.setAttribute("auth.result", "denied");
        return null;
      }

      const session = await repos.authSessions.findById(payload.sessionId);
      if (
        !session ||
        session.userId !== payload.userId ||
        session.revokedAt !== null ||
        session.expiresAt.getTime() <= Date.now()
      ) {
        span.setAttribute("auth.result", "denied");
        return null;
      }

      const user = await repos.users.findById(session.userId);
      if (!user) {
        span.setAttribute("auth.result", "denied");
        return null;
      }

      span.setAttribute("auth.result", "ok");
      return {
        user: toAuthUser(user),
        session: {
          id: session.id,
          userId: session.userId,
          expiresAt: session.expiresAt,
        },
      };
    } finally {
      span.end();
    }
  });
};
