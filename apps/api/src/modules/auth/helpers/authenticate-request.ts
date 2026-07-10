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

/** Extracts the token from an `Authorization: Bearer <token>` header, if any. */
export const readBearerToken = (request: FastifyRequest): string | null => {
  const header = request.headers.authorization;
  if (typeof header !== "string") return null;
  const spaceIndex = header.indexOf(" ");
  if (spaceIndex === -1) return null;
  const scheme = header.slice(0, spaceIndex);
  const token = header.slice(spaceIndex + 1).trim();
  if (scheme.toLowerCase() !== "bearer" || token.length === 0) return null;
  return token;
};

/**
 * Authenticates a request from the `rs_access` cookie (browser) or an
 * `Authorization: Bearer` access token (native mobile): verify the token, then
 * confirm the session is the token's own, unrevoked, and unexpired. When both
 * transports are present they must resolve to the same user and session,
 * otherwise the request is rejected — never silently pick one identity over
 * another. Returns `null` when unauthenticated (fail-closed). Shared by the
 * GraphQL context and plain Fastify routes (e.g. the realtime SSE endpoint).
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
      const cookieToken = readAccessCookie(request);
      const bearerToken = readBearerToken(request);
      span.setAttribute(
        "auth.transport",
        cookieToken && bearerToken ? "both" : bearerToken ? "bearer" : "cookie",
      );
      if (!cookieToken && !bearerToken) {
        span.setAttribute("auth.result", "missing");
        return null;
      }

      const payload = await verifyAccessToken(
        cookieToken ?? bearerToken ?? "",
        env.TOKEN_SECRET,
      );
      if (!payload) {
        span.setAttribute("auth.result", "denied");
        return null;
      }

      // Conflicting-identity guard: both transports present must name the
      // exact same session. A mismatch is rejected rather than resolved by
      // precedence.
      if (cookieToken && bearerToken) {
        const bearerPayload = await verifyAccessToken(
          bearerToken,
          env.TOKEN_SECRET,
        );
        if (
          !bearerPayload ||
          bearerPayload.userId !== payload.userId ||
          bearerPayload.sessionId !== payload.sessionId
        ) {
          span.setAttribute("auth.result", "denied");
          return null;
        }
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
