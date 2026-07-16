import { logger } from "@runsheet/observability";
import {
  type RealtimeEvent,
  type Subscription,
  workspaceRealtimeChannel,
} from "@runsheet/pubsub";
import type { FastifyPluginAsync } from "fastify";
import type { AppContext } from "@/app/app-context";
import { authenticateRequest } from "@/modules/auth/helpers/authenticate-request";

export type RealtimeRoutesOptions = { appContext: AppContext };

const HEARTBEAT_INTERVAL_MS = 25_000;

/**
 * Authenticated, workspace-scoped SSE stream. This is an operational streaming
 * primitive (a long-lived response), not a domain CRUD endpoint — hence a Fastify
 * route rather than GraphQL.
 *
 * Security (fail-closed): authenticates the `rs_access` cookie and subscribes ONLY
 * to the caller's own workspace channels, so a client never receives another
 * workspace's events. Payloads are minimal (ids + type); the client refetches the
 * affected data. The stream carries ephemeral notifications, never durable state.
 */
export const realtimeRoutes: FastifyPluginAsync<RealtimeRoutesOptions> = async (
  app,
  { appContext },
) => {
  app.get("/realtime/sse", async (request, reply) => {
    const auth = await authenticateRequest(appContext.repos, request);
    if (!auth) {
      return reply.code(401).send({
        error: { code: "UNAUTHENTICATED", message: "Authentication required" },
      });
    }

    // Subscription scope = the caller's active workspaces only.
    const memberships = await appContext.repos.workspaceMemberships.listForUser(
      {
        userId: auth.user.id,
      },
    );
    const workspaceIds = memberships.map(
      (membership) => membership.workspaceId,
    );

    // Take over the socket; from here we own the raw response.
    reply.hijack();
    const res = reply.raw;
    const writeSse = (chunk: string): void => {
      if (!res.writableEnded && !res.destroyed) res.write(chunk);
    };

    res.writeHead(200, {
      "content-type": "text/event-stream",
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
      // Defeat proxy response buffering (kamal-proxy / nginx) so events flush live.
      "x-accel-buffering": "no",
    });
    writeSse("retry: 5000\n\n");

    const send = (event: RealtimeEvent): void => {
      writeSse(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);
    };

    const subscriptions: Subscription[] = [];
    for (const workspaceId of workspaceIds) {
      subscriptions.push(
        await appContext.realtime.subscribeRealtime(
          workspaceRealtimeChannel(workspaceId),
          send,
        ),
      );
    }
    // Readiness marker (SSE comment): once flushed, every subscription is active.
    writeSse(": ready\n\n");

    const heartbeat = setInterval(() => {
      writeSse(": ping\n\n");
    }, HEARTBEAT_INTERVAL_MS);

    let closed = false;
    const cleanup = (): void => {
      if (closed) return;
      closed = true;
      clearInterval(heartbeat);
      void Promise.all(
        subscriptions.map((subscription) =>
          subscription.unsubscribe().catch(() => {}),
        ),
      );
    };
    request.raw.on("close", cleanup);
    res.on("error", cleanup);

    logger.debug({
      msg: "realtime.sse.opened",
      userId: auth.user.id,
      workspaces: workspaceIds.length,
    });
  });
};
