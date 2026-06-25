import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from "fastify";
import type { AppContext } from "@/app/app-context";
import {
  BRIEFING_ALLOWED_ORIGINS,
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

const applySecurityHeaders = (
  request: FastifyRequest,
  reply: FastifyReply,
): void => {
  reply.header("Cache-Control", "no-store");
  reply.header("Referrer-Policy", "no-referrer");
  reply.header("Vary", "Origin");
  const origin = request.headers.origin;
  if (origin !== undefined && BRIEFING_ALLOWED_ORIGINS.includes(origin)) {
    reply.header("Access-Control-Allow-Origin", origin);
  }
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

  app.options(BRIEFING_RESOLVE_PATH, async (request, reply) => {
    applySecurityHeaders(request, reply);
    reply.header("Access-Control-Allow-Methods", "POST, OPTIONS");
    reply.header("Access-Control-Allow-Headers", "content-type");
    return reply.code(204).send();
  });

  app.post(BRIEFING_RESOLVE_PATH, async (request, reply) => {
    applySecurityHeaders(request, reply);

    const ip = await ipRateLimit(request);
    if (!ip.isAllowed && ip.isExceeded) {
      request.log.warn({ bucket: "briefing-ip", msg: "rate_limit.exceeded" });
      return sendRateLimited(reply);
    }

    const key = readBodyKey(request.body);
    if (key === null) {
      await invalidKeyRateLimit(request);
      return sendUnavailable(reply);
    }

    const context = await resolveBriefingContext(appContext.repos, key);
    if (context.kind === "invalid_key") {
      const invalid = await invalidKeyRateLimit(request);
      if (!invalid.isAllowed && invalid.isExceeded) {
        request.log.warn({
          bucket: "briefing-invalid-key",
          msg: "rate_limit.exceeded",
        });
        return sendRateLimited(reply);
      }
      return sendUnavailable(reply);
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
