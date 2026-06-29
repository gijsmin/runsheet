import { createServer, type ServerResponse } from "node:http";
import type { DbProvider, Repositories } from "@runsheet/database";
import { logger } from "@runsheet/observability";

export type RuntimeStatus = {
  overLimitReconciliationWorker: boolean;
  valkeyStreamConsumer: boolean;
  emailOutboxBackstopWorker: boolean;
  billingOutboxBackstopWorker: boolean;
};

/**
 * Outbox stuck-row signal for alerting (oldest-queued age + queued/failed
 * counts per outbox). Shapes are derived from the repo `health()` methods so
 * they cannot drift.
 */
export type OutboxHealthSnapshot = {
  email: Awaited<ReturnType<Repositories["emailOutbox"]["health"]>>;
  billing: Awaited<ReturnType<Repositories["billingActionOutbox"]["health"]>>;
};

export type HealthServer = { stop: () => Promise<void> };

export type StartHealthServerArgs = {
  port: number;
  host: string;
  db: DbProvider;
  getStatus: () => RuntimeStatus;
  // Optional outbox stuck-row stats for the `/outbox` alerting endpoint. Kept
  // off the cheap `/health` liveness probe so a stats-query hiccup never flaps
  // liveness.
  getOutboxHealth?: () => Promise<OutboxHealthSnapshot>;
  // True once shutdown has begun; readiness then reports 503 so an orchestrator
  // stops routing to a draining worker (liveness stays 200 until exit).
  isDraining?: () => boolean;
};

const sendJson = (res: ServerResponse, status: number, body: unknown): void => {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
};

/** Starts the worker health/readiness HTTP server. */
export const startHealthServer = async (
  args: StartHealthServerArgs,
): Promise<HealthServer> => {
  const server = createServer((req, res) => {
    const path = (req.url ?? "/").split("?")[0];
    if (req.method !== "GET") {
      sendJson(res, 405, { error: "method_not_allowed" });
      return;
    }
    if (path === "/health") {
      sendJson(res, 200, { status: "ok", runtimes: args.getStatus() });
      return;
    }
    if (path === "/outbox") {
      const getOutboxHealth = args.getOutboxHealth;
      if (!getOutboxHealth) {
        sendJson(res, 404, { error: "not_found" });
        return;
      }
      getOutboxHealth()
        .then((snapshot) => sendJson(res, 200, snapshot))
        .catch((err: unknown) => {
          logger.warn({ err, msg: "Worker outbox health probe failed" });
          sendJson(res, 503, { status: "unavailable" });
        });
      return;
    }
    if (path === "/ready") {
      if (args.isDraining?.()) {
        sendJson(res, 503, { status: "draining" });
        return;
      }
      args.db
        .ping()
        .then(() => sendJson(res, 200, { status: "ready" }))
        .catch((err: unknown) => {
          logger.warn({ err, msg: "Worker readiness probe failed" });
          sendJson(res, 503, { status: "not_ready" });
        });
      return;
    }
    sendJson(res, 404, { error: "not_found" });
  });

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(args.port, args.host, () => {
      server.removeListener("error", reject);
      resolve();
    });
  });
  logger.info({ msg: "Worker health server listening", port: args.port });

  return {
    stop: () =>
      new Promise<void>((resolve) => {
        server.close(() => {
          logger.info({ msg: "Worker health server stopped" });
          resolve();
        });
      }),
  };
};
