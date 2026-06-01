import { timingSafeEqual } from "node:crypto";
import type { FastifyPluginAsync, FastifyRequest } from "fastify";
import type { AppContext } from "@/app/app-context";
import { env } from "@/app/config";

export type RegisterInternalEmailRoutesOptions = {
  appContext: AppContext;
};

const safeCompare = (a: string, b: string): boolean => {
  if (a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a), Buffer.from(b));
};

const extractBearer = (request: FastifyRequest): string | null => {
  const header = request.headers.authorization;
  if (!header || typeof header !== "string") return null;
  const [scheme, token] = header.split(" ", 2);
  if (scheme?.toLowerCase() !== "bearer" || !token) return null;
  return token;
};

const authorize = (request: FastifyRequest): boolean => {
  const token = extractBearer(request);
  if (!token) return false;
  return safeCompare(token, env.email.internalHmacSecret);
};

/**
 * Internal HTTP routes for email ops. Endpoints require a Bearer token
 * matching `MAIL_INTERNAL_HMAC_SECRET`.
 */
export const registerInternalEmailRoutes: FastifyPluginAsync<
  RegisterInternalEmailRoutesOptions
> = async (app, { appContext }) => {
  app.get("/internal/email/health", async (request, reply) => {
    if (!authorize(request)) {
      return reply.code(401).send({ error: { code: "UNAUTHENTICATED" } });
    }
    const failedSince = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const health = await appContext.repos.emailOutbox.health(failedSince);
    return reply.send(health);
  });
};
