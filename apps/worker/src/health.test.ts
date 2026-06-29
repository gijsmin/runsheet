import type { DbProvider } from "@runsheet/database";
import { afterEach, describe, expect, it } from "vitest";
import {
  type HealthServer,
  type OutboxHealthSnapshot,
  type RuntimeStatus,
  startHealthServer,
} from "./health";

const STATUS: RuntimeStatus = {
  overLimitReconciliationWorker: true,
  valkeyStreamConsumer: false,
  emailOutboxBackstopWorker: true,
  billingOutboxBackstopWorker: true,
};

const OUTBOX_SNAPSHOT: OutboxHealthSnapshot = {
  email: {
    queuedCount: 2,
    processingCount: 0,
    failedRecentCount: 1,
    oldestQueuedAgeMs: 4_000,
  },
  billing: {
    pendingCount: 1,
    processingCount: 0,
    failedRecentCount: 0,
    exhaustedCount: 0,
    oldestPendingAgeMs: 9_000,
  },
};

const createDb = (pingImpl: () => Promise<void>): DbProvider =>
  ({ ping: pingImpl }) as unknown as DbProvider;

let server: HealthServer | null = null;

afterEach(async () => {
  if (server) await server.stop();
  server = null;
});

describe("worker health server", () => {
  it("serves liveness, readiness, and 404s on a real socket", async () => {
    const port = 39_517;
    server = await startHealthServer({
      port,
      host: "127.0.0.1",
      db: createDb(async () => {}),
      getStatus: () => STATUS,
    });

    const health = await fetch(`http://127.0.0.1:${port}/health`);
    expect(health.status).toBe(200);
    expect(await health.json()).toEqual({ status: "ok", runtimes: STATUS });

    const ready = await fetch(`http://127.0.0.1:${port}/ready`);
    expect(ready.status).toBe(200);
    expect(await ready.json()).toEqual({ status: "ready" });

    const missing = await fetch(`http://127.0.0.1:${port}/nope`);
    expect(missing.status).toBe(404);
  });

  it("reports 503 from /ready when the DB ping fails", async () => {
    const port = 39_518;
    server = await startHealthServer({
      port,
      host: "127.0.0.1",
      db: createDb(async () => {
        throw new Error("db down");
      }),
      getStatus: () => STATUS,
    });

    const ready = await fetch(`http://127.0.0.1:${port}/ready`);
    expect(ready.status).toBe(503);
    expect(await ready.json()).toEqual({ status: "not_ready" });
  });

  it("serves outbox health stats from /outbox", async () => {
    const port = 39_519;
    server = await startHealthServer({
      port,
      host: "127.0.0.1",
      db: createDb(async () => {}),
      getStatus: () => STATUS,
      getOutboxHealth: async () => OUTBOX_SNAPSHOT,
    });

    const res = await fetch(`http://127.0.0.1:${port}/outbox`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(OUTBOX_SNAPSHOT);
  });

  it("reports 503 from /outbox when the stats query fails", async () => {
    const port = 39_520;
    server = await startHealthServer({
      port,
      host: "127.0.0.1",
      db: createDb(async () => {}),
      getStatus: () => STATUS,
      getOutboxHealth: async () => {
        throw new Error("stats query failed");
      },
    });

    const res = await fetch(`http://127.0.0.1:${port}/outbox`);
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ status: "unavailable" });
  });

  it("404s on /outbox when no stats provider is wired", async () => {
    const port = 39_521;
    server = await startHealthServer({
      port,
      host: "127.0.0.1",
      db: createDb(async () => {}),
      getStatus: () => STATUS,
    });

    const res = await fetch(`http://127.0.0.1:${port}/outbox`);
    expect(res.status).toBe(404);
  });
});
