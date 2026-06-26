import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from "fastify";
import type { AppContext } from "@/app/app-context";
import {
  BRIEFING_ATTENDEE_RATE_LIMIT_PER_MINUTE,
  BRIEFING_INVALID_KEY_ATTEMPTS_PER_IP_PER_HOUR,
  BRIEFING_IP_RATE_LIMIT_PER_MINUTE,
  BRIEFING_RESOLVE_PATH,
} from "../constants";
import { renderResolvedBriefing, resolveBriefingContext } from "../render";

export type RegisterBriefingResolveRouteOptions = { appContext: AppContext };

type BriefingRequest = FastifyRequest & { briefingAttendeeId?: string };

const readBodyKey = (body: unknown): string | null => {
  if (typeof body !== "object" || body === null) return null;
  const key = (body as { key?: unknown }).key;
  return typeof key === "string" ? key : null;
};

const applySecurityHeaders = (reply: FastifyReply): void => {
  // CORS (Access-Control-*, Vary: Origin) is applied by the per-path
  // @fastify/cors delegate in build-app; these are the briefing-specific
  // response headers that must accompany every personalized response.
  reply.header("Cache-Control", "no-store");
  reply.header("Referrer-Policy", "no-referrer");
};

/**
 * Public, unauthenticated resolve endpoint (spec 0037, task 03). The access key
 * arrives only in the JSON body `{ key }` — never a path/query param. Every
 * failure (bad/missing key, gated attendee, misconfigured template, internal
 * error) collapses to a single generic `{ state: "unavailable" }` — no oracle.
 * Buckets: per-IP (all requests), per-attendee (post-resolve, keyed on the
 * non-secret attendee id), and invalid-key/IP/hour (enumeration brake).
 */
export const registerBriefingResolveRoute: FastifyPluginAsync<
  RegisterBriefingResolveRouteOptions
> = async (app, { appContext }) => {
  const ipRateLimit = app.createRateLimit({
    max: BRIEFING_IP_RATE_LIMIT_PER_MINUTE,
    timeWindow: 60_000,
  });
  const invalidKeyRateLimit = app.createRateLimit({
    max: BRIEFING_INVALID_KEY_ATTEMPTS_PER_IP_PER_HOUR,
    timeWindow: 60 * 60_000,
  });
  const attendeeRateLimit = app.createRateLimit({
    max: BRIEFING_ATTENDEE_RATE_LIMIT_PER_MINUTE,
    timeWindow: 60_000,
    keyGenerator: (request) =>
      (request as BriefingRequest).briefingAttendeeId ?? request.ip,
  });

  const sendRateLimited = (reply: FastifyReply): FastifyReply =>
    reply.code(429).send({ code: "RATE_LIMITED" });
  const sendUnavailable = (reply: FastifyReply): FastifyReply =>
    reply.send({ state: "unavailable" });

  // Count an invalid/malformed/missing-key attempt toward the enumeration-brake
  // bucket and return a 429 reply once it tips over the limit, else null. Used
  // for both a missing body key and a well-formed-but-unknown key so malformed
  // probes can't bypass the per-IP/hour cap.
  const enforceInvalidKeyLimit = async (
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply | null> => {
    const invalid = await invalidKeyRateLimit(request);
    if (!invalid.isAllowed && invalid.isExceeded) {
      request.log.warn({
        bucket: "briefing-invalid-key",
        msg: "rate_limit.exceeded",
      });
      return sendRateLimited(reply);
    }
    return null;
  };

  // OPTIONS preflight is handled by the per-path @fastify/cors delegate.
  app.post(BRIEFING_RESOLVE_PATH, async (request, reply) => {
    applySecurityHeaders(reply);

    const ip = await ipRateLimit(request);
    if (!ip.isAllowed && ip.isExceeded) {
      request.log.warn({ bucket: "briefing-ip", msg: "rate_limit.exceeded" });
      return sendRateLimited(reply);
    }

    const key = readBodyKey(request.body);
    if (key === null) {
      return (
        (await enforceInvalidKeyLimit(request, reply)) ?? sendUnavailable(reply)
      );
    }

    const context = await resolveBriefingContext(appContext.repos, key);
    if (context.kind === "invalid_key") {
      return (
        (await enforceInvalidKeyLimit(request, reply)) ?? sendUnavailable(reply)
      );
    }
    if (context.kind === "gated") return sendUnavailable(reply);

    (request as BriefingRequest).briefingAttendeeId =
      context.context.attendeeId;
    const perAttendee = await attendeeRateLimit(request);
    if (!perAttendee.isAllowed && perAttendee.isExceeded) {
      request.log.warn({
        bucket: "briefing-attendee",
        msg: "rate_limit.exceeded",
      });
      return sendRateLimited(reply);
    }

    const result = await renderResolvedBriefing(
      { repos: appContext.repos, storage: appContext.storage },
      context.attendee,
    );
    if (result.state === "ok") {
      return reply.send({ state: "ok", model: result.model });
    }
    if (result.state === "no_template") {
      return reply.send({ state: "no_template" });
    }
    return sendUnavailable(reply);
  });
};
