import type { DbProvider, DomainEvent, Repositories } from "@runsheet/database";
import { DomainEventKind } from "@runsheet/events";
import { describe, expect, it, vi } from "vitest";
import type { DomainEventDispatcher } from "./dispatcher";
import { createDomainEventRelay, runDomainEventRelayOnce } from "./relay";

const EVENT_ID = "87117d87-8288-4e77-bd4b-55a2473b09b0";
const WORKSPACE_ID = "b71d9a5f-2425-420c-8a69-367f793f345a";
const WORKER_ID = "relay-test-worker";

type DomainEventsRepoMock = Pick<
  Repositories["domainEvents"],
  "claimBatch" | "markFailed" | "markPublished"
>;

const createDomainEvent = (
  overrides: Partial<DomainEvent> = {},
): DomainEvent => ({
  id: EVENT_ID,
  workspaceId: WORKSPACE_ID,
  kind: DomainEventKind.SystemTest,
  payload: { message: "relay" },
  occurredAt: new Date("2026-05-21T10:00:00.000Z"),
  publishedAt: null,
  attempts: 0,
  lastError: null,
  lockedAt: null,
  lockedBy: null,
  deadLetteredAt: null,
  ...overrides,
});

const createRepos = (domainEvents: DomainEventsRepoMock): Repositories =>
  ({ domainEvents }) as unknown as Repositories;

const createDbProvider = (domainEvents: DomainEventsRepoMock): DbProvider => ({
  getDb: () => {
    throw new Error("relay tests should use repos only");
  },
  getRepos: () => createRepos(domainEvents),
  transaction: async (fn) =>
    fn({
      repos: createRepos(domainEvents),
      db: undefined as never,
    }),
  ping: async () => {},
  closeDb: async () => {},
  isConfigured: true,
});

const config = { batchSize: 10, maxAttempts: 5, leaseMs: 60_000 };

const createMocks = () => {
  const claimBatch = vi.fn<Repositories["domainEvents"]["claimBatch"]>();
  const markPublished = vi.fn<Repositories["domainEvents"]["markPublished"]>();
  const markFailed = vi.fn<Repositories["domainEvents"]["markFailed"]>();
  markPublished.mockResolvedValue(true);
  markFailed.mockResolvedValue(true);
  return { claimBatch, markPublished, markFailed };
};

describe("runDomainEventRelayOnce", () => {
  it("marks claimed domain events published after successful dispatch", async () => {
    const event = createDomainEvent();
    const { claimBatch, markPublished, markFailed } = createMocks();
    claimBatch.mockResolvedValue([event]);
    const dispatch = vi.fn<DomainEventDispatcher["dispatch"]>();
    dispatch.mockResolvedValue(undefined);

    const result = await runDomainEventRelayOnce(
      createDbProvider({ claimBatch, markFailed, markPublished }),
      { dispatch },
      WORKER_ID,
      config,
    );

    expect(result).toEqual({
      claimed: 1,
      published: 1,
      failed: 0,
      deadLettered: 0,
      leaseLost: 0,
    });
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        id: event.id,
        kind: DomainEventKind.SystemTest,
        payload: { message: "relay" },
      }),
    );
    expect(markPublished).toHaveBeenCalledWith({
      id: event.id,
      workerId: WORKER_ID,
    });
    expect(markFailed).not.toHaveBeenCalled();
  });

  it("records a failed dispatch attempt with the error message", async () => {
    const event = createDomainEvent({ attempts: 2 });
    const { claimBatch, markPublished, markFailed } = createMocks();
    claimBatch.mockResolvedValue([event]);
    const dispatch = vi.fn<DomainEventDispatcher["dispatch"]>();
    dispatch.mockRejectedValue(new Error("subscriber failed"));

    const result = await runDomainEventRelayOnce(
      createDbProvider({ claimBatch, markFailed, markPublished }),
      { dispatch },
      WORKER_ID,
      config,
    );

    expect(result).toEqual({
      claimed: 1,
      published: 0,
      failed: 1,
      deadLettered: 0,
      leaseLost: 0,
    });
    expect(markPublished).not.toHaveBeenCalled();
    expect(markFailed).toHaveBeenCalledWith({
      id: event.id,
      workerId: WORKER_ID,
      error: "subscriber failed",
      maxAttempts: config.maxAttempts,
      now: expect.any(Date),
    });
  });

  it("counts a dead-letter when the final attempt fails", async () => {
    const event = createDomainEvent({ attempts: config.maxAttempts - 1 });
    const { claimBatch, markPublished, markFailed } = createMocks();
    claimBatch.mockResolvedValue([event]);
    const dispatch = vi.fn<DomainEventDispatcher["dispatch"]>();
    dispatch.mockRejectedValue(new Error("final failure"));

    const result = await runDomainEventRelayOnce(
      createDbProvider({ claimBatch, markFailed, markPublished }),
      { dispatch },
      WORKER_ID,
      config,
    );

    expect(result).toEqual({
      claimed: 1,
      published: 0,
      failed: 0,
      deadLettered: 1,
      leaseLost: 0,
    });
  });

  it("counts a lease-lost row when markPublished reports the lease was reclaimed", async () => {
    const event = createDomainEvent();
    const { claimBatch, markPublished, markFailed } = createMocks();
    claimBatch.mockResolvedValue([event]);
    markPublished.mockResolvedValue(false);
    const dispatch = vi.fn<DomainEventDispatcher["dispatch"]>();
    dispatch.mockResolvedValue(undefined);

    const result = await runDomainEventRelayOnce(
      createDbProvider({ claimBatch, markFailed, markPublished }),
      { dispatch },
      WORKER_ID,
      config,
    );

    expect(result).toEqual({
      claimed: 1,
      published: 0,
      failed: 0,
      deadLettered: 0,
      leaseLost: 1,
    });
  });

  it("records invalid persisted rows as failed attempts", async () => {
    const event = createDomainEvent({ payload: {} });
    const { claimBatch, markPublished, markFailed } = createMocks();
    claimBatch.mockResolvedValue([event]);
    const dispatch = vi.fn<DomainEventDispatcher["dispatch"]>();
    dispatch.mockResolvedValue(undefined);

    const result = await runDomainEventRelayOnce(
      createDbProvider({ claimBatch, markFailed, markPublished }),
      { dispatch },
      WORKER_ID,
      config,
    );

    expect(result).toEqual({
      claimed: 1,
      published: 0,
      failed: 1,
      deadLettered: 0,
      leaseLost: 0,
    });
    expect(dispatch).not.toHaveBeenCalled();
    expect(markPublished).not.toHaveBeenCalled();
    expect(markFailed).toHaveBeenCalledWith(
      expect.objectContaining({ id: event.id, workerId: WORKER_ID }),
    );
  });

  it("settles each row independently when one subscriber throws mid-batch", async () => {
    const ok = createDomainEvent({
      id: "11111111-1111-4111-8111-111111111111",
    });
    const bad = createDomainEvent({
      id: "22222222-2222-4222-8222-222222222222",
    });
    const { claimBatch, markPublished, markFailed } = createMocks();
    claimBatch.mockResolvedValue([ok, bad]);
    const dispatch = vi.fn<DomainEventDispatcher["dispatch"]>();
    dispatch.mockImplementation(async (event) => {
      if (event.id === bad.id) throw new Error("only the bad one fails");
    });

    const result = await runDomainEventRelayOnce(
      createDbProvider({ claimBatch, markFailed, markPublished }),
      { dispatch },
      WORKER_ID,
      config,
    );

    expect(result).toEqual({
      claimed: 2,
      published: 1,
      failed: 1,
      deadLettered: 0,
      leaseLost: 0,
    });
    expect(markPublished).toHaveBeenCalledWith({
      id: ok.id,
      workerId: WORKER_ID,
    });
    expect(markFailed).toHaveBeenCalledWith(
      expect.objectContaining({ id: bad.id }),
    );
  });

  it("starts the dormant relay loop and stops the interval cleanly", async () => {
    const { claimBatch, markPublished, markFailed } = createMocks();
    claimBatch.mockResolvedValue([]);
    const dispatch = vi.fn<DomainEventDispatcher["dispatch"]>();
    const relay = createDomainEventRelay(
      createDbProvider({ claimBatch, markFailed, markPublished }),
      { dispatch },
      { ...config, pollIntervalMs: 60_000 },
    );

    relay.start();

    try {
      await vi.waitFor(() => expect(claimBatch).toHaveBeenCalledTimes(1));
    } finally {
      await relay.stop();
    }
  });
});
