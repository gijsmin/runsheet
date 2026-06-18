import type { DbProvider } from "@runsheet/database";
import { afterEach, describe, expect, it } from "vitest";
import {
  type HealthServer,
  type RuntimeStatus,
  startHealthServer,
} from "./health";

const STATUS: RuntimeStatus = {
  overLimitReconciliationWorker: true,
  pubsubPushServer: false,
  emailOutboxBackstopWorker: true,
  billingOutboxBackstopWorker: true,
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
});
