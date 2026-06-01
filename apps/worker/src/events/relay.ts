import { randomUUID } from "node:crypto";
import { hostname } from "node:os";
import type { DbProvider, DomainEvent } from "@runsheet/database";
import {
  DomainEventKind,
  getKnownPayloadKeys,
  type PersistedDomainEvent,
  parsePersistedDomainEvent,
} from "@runsheet/events";
import { logger } from "@runsheet/observability";
import type { DomainEventDispatcher } from "./dispatcher";

export type RelayConfig = {
  pollIntervalMs: number;
  batchSize: number;
  maxAttempts: number;
  leaseMs: number;
};

type RelayHandle = {
  start: () => void;
  stop: () => Promise<void>;
};

export type RelayTickResult = {
  claimed: number;
  published: number;
  failed: number;
  deadLettered: number;
  leaseLost: number;
};

/** Claims one relay batch, then dispatches rows outside the claim transaction. */
export const runDomainEventRelayOnce = async (
  db: DbProvider,
  dispatcher: DomainEventDispatcher,
  workerId: string,
  config: Pick<RelayConfig, "batchSize" | "maxAttempts" | "leaseMs">,
): Promise<RelayTickResult> => {
  const now = new Date();
  const leaseCutoff = new Date(now.getTime() - config.leaseMs);
  const rows = await db.transaction(({ repos }) =>
    repos.domainEvents.claimBatch({
      workerId,
      batchSize: config.batchSize,
      maxAttempts: config.maxAttempts,
      now,
      leaseCutoff,
    }),
  );

  let published = 0;
  let failed = 0;
  let deadLettered = 0;
  let leaseLost = 0;
  for (const row of rows) {
    const outcome = await settleRow(
      db,
      dispatcher,
      workerId,
      row,
      config.maxAttempts,
    );
    if (outcome === "published") published += 1;
    else if (outcome === "dead-lettered") deadLettered += 1;
    else if (outcome === "lease-lost") leaseLost += 1;
    else failed += 1;
  }

  return { claimed: rows.length, published, failed, deadLettered, leaseLost };
};

/** Builds the dormant domain-event relay loop without starting it. */
export const createDomainEventRelay = (
  db: DbProvider,
  dispatcher: DomainEventDispatcher,
  config: RelayConfig,
): RelayHandle => {
  const workerId = buildWorkerId();
  let timer: ReturnType<typeof setInterval> | null = null;
  let stopped = false;
  let tickInFlight = false;
  let firstSuccessLogged = false;
  let resolveStopped: (() => void) | null = null;

  const runTick = async (): Promise<void> => {
    if (stopped || tickInFlight) return;
    tickInFlight = true;
    try {
      await runDomainEventRelayOnce(db, dispatcher, workerId, config);
      if (!firstSuccessLogged) {
        firstSuccessLogged = true;
        logger.info({ msg: "Domain event relay first tick succeeded" });
      }
    } catch (err) {
      logger.error({ err, msg: "Domain event relay tick failed" });
    } finally {
      tickInFlight = false;
      if (stopped) resolveStopped?.();
    }
  };

  return {
    start: () => {
      if (timer) return;
      void runTick();
      timer = setInterval(() => {
        void runTick();
      }, config.pollIntervalMs);
      logger.info({
        msg: "Domain event relay started",
        pollIntervalMs: config.pollIntervalMs,
        batchSize: config.batchSize,
        workerId,
      });
    },
    stop: () =>
      new Promise<void>((resolve) => {
        stopped = true;
        if (timer) {
          clearInterval(timer);
          timer = null;
        }
        if (!tickInFlight) {
          logger.info({ msg: "Domain event relay stopped" });
          resolve();
          return;
        }
        resolveStopped = () => {
          logger.info({ msg: "Domain event relay stopped" });
          resolve();
        };
      }),
  };
};

type DomainEventKindValue =
  (typeof DomainEventKind)[keyof typeof DomainEventKind];

const isKnownDomainEventKind = (kind: string): kind is DomainEventKindValue =>
  (Object.values(DomainEventKind) as string[]).includes(kind);

const collectUnknownPayloadKeys = (
  kind: string,
  payload: unknown,
): string[] => {
  if (payload === null || typeof payload !== "object") return [];
  if (!isKnownDomainEventKind(kind)) return [];
  const known = new Set<string>(getKnownPayloadKeys(kind));
  return Object.keys(payload as Record<string, unknown>).filter(
    (key) => !known.has(key),
  );
};

const toPersistedDomainEvent = (row: DomainEvent): PersistedDomainEvent =>
  parsePersistedDomainEvent(row);

const buildWorkerId = (): string =>
  `${hostname()}-${process.pid}-${randomUUID()}`;

const settleRow = async (
  db: DbProvider,
  dispatcher: DomainEventDispatcher,
  workerId: string,
  row: DomainEvent,
  maxAttempts: number,
): Promise<"published" | "failed" | "dead-lettered" | "lease-lost"> => {
  const repos = db.getRepos();
  try {
    const event = toPersistedDomainEvent(row);
    const unknownKeys = collectUnknownPayloadKeys(row.kind, row.payload);
    if (unknownKeys.length > 0) {
      logger.debug({
        eventId: row.id,
        kind: row.kind,
        unknownKeys,
        msg: "Domain event payload has unknown fields (forward-compatible)",
      });
    }
    await dispatcher.dispatch(event);
    const held = await repos.domainEvents.markPublished({
      id: row.id,
      workerId,
    });
    if (!held) {
      logger.warn({
        eventId: row.id,
        kind: row.kind,
        workerId,
        msg: "Domain event relay lease lost",
      });
      return "lease-lost";
    }
    return "published";
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const nextAttempts = row.attempts + 1;
    const deadLettered = nextAttempts >= maxAttempts;
    const held = await repos.domainEvents.markFailed({
      id: row.id,
      workerId,
      error: message,
      maxAttempts,
      now: new Date(),
    });
    if (!held) {
      logger.warn({
        eventId: row.id,
        kind: row.kind,
        workerId,
        msg: "Domain event relay lease lost",
      });
      return "lease-lost";
    }
    const log = deadLettered ? logger.error : logger.warn;
    log({
      eventId: row.id,
      kind: row.kind,
      attempts: nextAttempts,
      deadLettered,
      msg: deadLettered
        ? "Domain event dead-lettered after exhausting retries"
        : "Domain event dispatch failed",
    });
    return deadLettered ? "dead-lettered" : "failed";
  }
};
