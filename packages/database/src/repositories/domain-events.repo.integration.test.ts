import { randomUUID } from "node:crypto";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { type DomainEvent, workspaces } from "../schema";
import {
  getTestDatabaseUrl,
  runTestMigrations,
  truncateAll,
} from "../test/helpers/db";
import type { Db } from "../types";
import { createRepositories, type Repositories } from ".";

const SKIP = !getTestDatabaseUrl();

const WORKER_A = "worker-a";
const WORKER_B = "worker-b";

describe.skipIf(SKIP)("domainEvents repository", () => {
  let pg: ReturnType<typeof postgres>;
  let db: Db;
  let repos: Repositories;

  beforeAll(async () => {
    const url = getTestDatabaseUrl();
    if (!url) return;
    await runTestMigrations(url);
    pg = postgres(url, { max: 2 });
    db = drizzle(pg, { schema: await import("../schema") });
    repos = createRepositories(db);
  });

  afterAll(async () => {
    if (pg) await pg.end({ timeout: 5 });
  });

  beforeEach(async () => {
    await truncateAll(db);
  });

  const claim = (workerId: string, batchSize = 10): Promise<DomainEvent[]> =>
    db.transaction((tx) =>
      createRepositories(tx).domainEvents.claimBatch({
        workerId,
        batchSize,
        maxAttempts: 3,
        now: new Date(),
        leaseCutoff: new Date(Date.now() - 60_000),
      }),
    );

  it("stamps the lease on claim and marks published when the lease is held", async () => {
    const workspace = await insertWorkspace();
    const id = await repos.domainEvents.insert({
      workspaceId: workspace.id,
      kind: "system.test",
      payload: { message: "ok" },
    });

    const claimed = await claim(WORKER_A);
    expect(claimed.map((row) => row.id)).toEqual([id]);
    expect(claimed[0]?.lockedBy).toBe(WORKER_A);

    const published = await repos.domainEvents.markPublished({
      id,
      workerId: WORKER_A,
    });
    expect(published).toBe(true);

    const row = await repos.domainEvents.findById(id);
    expect(row?.publishedAt).toBeInstanceOf(Date);
    expect(row?.lockedAt).toBeNull();
    expect(row?.lockedBy).toBeNull();
  });

  it("rejects settle calls from a worker that does not hold the lease", async () => {
    const workspace = await insertWorkspace();
    const id = await repos.domainEvents.insert({
      workspaceId: workspace.id,
      kind: "system.test",
      payload: { message: "ok" },
    });
    await claim(WORKER_A);

    const publishedByB = await repos.domainEvents.markPublished({
      id,
      workerId: WORKER_B,
    });
    const failedByB = await repos.domainEvents.markFailed({
      id,
      workerId: WORKER_B,
      error: "not my lease",
      maxAttempts: 3,
      now: new Date(),
    });

    expect(publishedByB).toBe(false);
    expect(failedByB).toBe(false);
    const row = await repos.domainEvents.findById(id);
    expect(row?.publishedAt).toBeNull();
    expect(row?.attempts).toBe(0);
  });

  it("dead-letters a row once attempts reach maxAttempts", async () => {
    const workspace = await insertWorkspace();
    const id = await repos.domainEvents.insert({
      workspaceId: workspace.id,
      kind: "system.test",
      payload: { message: "ok" },
    });

    for (let attempt = 1; attempt <= 3; attempt += 1) {
      const claimed = await claim(WORKER_A);
      expect(claimed.map((row) => row.id)).toEqual([id]);
      await repos.domainEvents.markFailed({
        id,
        workerId: WORKER_A,
        error: `failure ${attempt}`,
        maxAttempts: 3,
        now: new Date(),
      });
    }

    const row = await repos.domainEvents.findById(id);
    expect(row?.attempts).toBe(3);
    expect(row?.deadLetteredAt).toBeInstanceOf(Date);
    expect(row?.lastError).toBe("failure 3");

    // Dead-lettered rows are no longer claimable.
    expect(await claim(WORKER_A)).toEqual([]);
    expect(await repos.domainEvents.countDeadLettered()).toBe(1);
    const deadLettered = await repos.domainEvents.listDeadLettered();
    expect(deadLettered.map((row) => row.id)).toEqual([id]);
  });

  it("requeues a dead-lettered row so the relay can re-claim it", async () => {
    const workspace = await insertWorkspace();
    const id = await repos.domainEvents.insert({
      workspaceId: workspace.id,
      kind: "system.test",
      payload: { message: "ok" },
    });
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      await claim(WORKER_A);
      await repos.domainEvents.markFailed({
        id,
        workerId: WORKER_A,
        error: "boom",
        maxAttempts: 3,
        now: new Date(),
      });
    }

    const requeued = await repos.domainEvents.requeueDeadLettered(id);
    expect(requeued).toBe(true);

    const row = await repos.domainEvents.findById(id);
    expect(row?.deadLetteredAt).toBeNull();
    expect(row?.attempts).toBe(0);
    const claimed = await claim(WORKER_A);
    expect(claimed.map((row) => row.id)).toEqual([id]);
  });

  it("uses skip locked so concurrent claimers do not receive the same row", async () => {
    const workspace = await insertWorkspace();
    const firstId = await repos.domainEvents.insert({
      workspaceId: workspace.id,
      kind: "system.test",
      payload: { message: "first" },
      occurredAt: new Date("2026-05-21T10:00:00.000Z"),
    });
    const secondId = await repos.domainEvents.insert({
      workspaceId: workspace.id,
      kind: "system.test",
      payload: { message: "second" },
      occurredAt: new Date("2026-05-21T10:01:00.000Z"),
    });

    let releaseFirstTransaction: () => void = () => {};
    const releaseFirstTransactionPromise = new Promise<void>((resolve) => {
      releaseFirstTransaction = resolve;
    });
    let resolveFirstClaim: (rows: DomainEvent[]) => void = () => {};
    const firstClaimPromise = new Promise<DomainEvent[]>((resolve) => {
      resolveFirstClaim = resolve;
    });

    const firstTransaction = db.transaction(async (tx) => {
      const claimed = await createRepositories(tx).domainEvents.claimBatch({
        workerId: WORKER_A,
        batchSize: 1,
        maxAttempts: 3,
        now: new Date(),
        leaseCutoff: new Date(Date.now() - 60_000),
      });
      resolveFirstClaim(claimed);
      await releaseFirstTransactionPromise;
      return claimed;
    });

    const firstClaim = await firstClaimPromise;
    expect(firstClaim.map((row) => row.id)).toEqual([firstId]);

    let secondClaim: DomainEvent[] = [];
    try {
      secondClaim = await db.transaction(async (tx) =>
        createRepositories(tx).domainEvents.claimBatch({
          workerId: WORKER_B,
          batchSize: 10,
          maxAttempts: 3,
          now: new Date(),
          leaseCutoff: new Date(Date.now() - 60_000),
        }),
      );
    } finally {
      releaseFirstTransaction();
    }

    await firstTransaction;
    expect(secondClaim.map((row) => row.id)).toEqual([secondId]);
  });

  it("re-claims a row whose lease has expired", async () => {
    const workspace = await insertWorkspace();
    const id = await repos.domainEvents.insert({
      workspaceId: workspace.id,
      kind: "system.test",
      payload: { message: "ok" },
    });

    // First claim stamps a lease that is already older than the cutoff below.
    const staleNow = new Date(Date.now() - 120_000);
    await db.transaction((tx) =>
      createRepositories(tx).domainEvents.claimBatch({
        workerId: WORKER_A,
        batchSize: 10,
        maxAttempts: 3,
        now: staleNow,
        leaseCutoff: new Date(staleNow.getTime() - 60_000),
      }),
    );

    const reclaimed = await claim(WORKER_B);
    expect(reclaimed.map((row) => row.id)).toEqual([id]);
    expect(reclaimed[0]?.lockedBy).toBe(WORKER_B);
  });

  const insertWorkspace = async () => {
    const [workspace] = await db
      .insert(workspaces)
      .values({
        name: "Domain Events Repo Workspace",
        slug: `domain-events-repo-${randomUUID()}`,
      })
      .returning();
    if (!workspace) throw new Error("insertWorkspace returned no rows");
    return workspace;
  };
});
