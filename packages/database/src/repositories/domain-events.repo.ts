import {
  and,
  asc,
  count,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
  lt,
  or,
} from "drizzle-orm";
import { throwRepoInvariant } from "../errors";
import { type DomainEvent, domainEvents } from "../schema";
import type { DbClient } from "../types";

export type InsertDomainEventInput = {
  workspaceId: string;
  kind: string;
  payload: Record<string, unknown>;
  occurredAt?: Date;
};

export type ClaimDomainEventsOptions = {
  workerId: string;
  batchSize: number;
  maxAttempts: number;
  now: Date;
  leaseCutoff: Date;
};

export type SettleDomainEventInput = {
  id: string;
  workerId: string;
};

export type FailDomainEventInput = {
  id: string;
  workerId: string;
  error: string;
  maxAttempts: number;
  now: Date;
};

export type DomainEventsRepository = ReturnType<
  typeof createDomainEventsRepository
>;

/** Repository factory for transactional domain-event outbox rows. */
export const createDomainEventsRepository = (db: DbClient) => ({
  /** Inserts one pending domain event and returns its id. */
  insert: async (input: InsertDomainEventInput): Promise<string> => {
    const [row] = await db
      .insert(domainEvents)
      .values({
        workspaceId: input.workspaceId,
        kind: input.kind,
        payload: input.payload,
        ...(input.occurredAt ? { occurredAt: input.occurredAt } : {}),
      })
      .returning({ id: domainEvents.id });
    if (!row) {
      return throwRepoInvariant(
        "domainEvents",
        "insert",
        "insert returned no rows",
      );
    }
    return row.id;
  },

  /** Claims a batch by stamping the lease; run inside a transaction (FOR UPDATE SKIP LOCKED). */
  claimBatch: async (
    options: ClaimDomainEventsOptions,
  ): Promise<DomainEvent[]> => {
    const claimable = await db
      .select({ id: domainEvents.id })
      .from(domainEvents)
      .where(
        and(
          isNull(domainEvents.publishedAt),
          isNull(domainEvents.deadLetteredAt),
          lt(domainEvents.attempts, options.maxAttempts),
          or(
            isNull(domainEvents.lockedAt),
            lt(domainEvents.lockedAt, options.leaseCutoff),
          ),
        ),
      )
      .orderBy(asc(domainEvents.occurredAt))
      .limit(options.batchSize)
      .for("update", { skipLocked: true });

    if (claimable.length === 0) return [];
    const ids = claimable.map((row) => row.id);
    return db
      .update(domainEvents)
      .set({ lockedAt: options.now, lockedBy: options.workerId })
      .where(inArray(domainEvents.id, ids))
      .returning();
  },

  /** Marks published only if the caller still owns the lease; returns true when it did. */
  markPublished: async (input: SettleDomainEventInput): Promise<boolean> => {
    const updated = await db
      .update(domainEvents)
      .set({
        publishedAt: new Date(),
        lastError: null,
        lockedAt: null,
        lockedBy: null,
      })
      .where(
        and(
          eq(domainEvents.id, input.id),
          eq(domainEvents.lockedBy, input.workerId),
        ),
      )
      .returning({ id: domainEvents.id });
    return updated.length > 0;
  },

  /** Records a failed attempt (dead-letters at max) only if the caller owns the lease. */
  markFailed: async (input: FailDomainEventInput): Promise<boolean> => {
    const [current] = await db
      .select({ attempts: domainEvents.attempts })
      .from(domainEvents)
      .where(
        and(
          eq(domainEvents.id, input.id),
          eq(domainEvents.lockedBy, input.workerId),
        ),
      )
      .limit(1);
    if (!current) return false;

    const nextAttempts = current.attempts + 1;
    const deadLettered = nextAttempts >= input.maxAttempts;
    await db
      .update(domainEvents)
      .set({
        attempts: nextAttempts,
        lastError: input.error,
        lockedAt: null,
        lockedBy: null,
        deadLetteredAt: deadLettered ? input.now : null,
      })
      .where(
        and(
          eq(domainEvents.id, input.id),
          eq(domainEvents.lockedBy, input.workerId),
        ),
      );
    return true;
  },

  /** Finds a domain event by id for tests and operator inspection. */
  findById: async (id: string): Promise<DomainEvent | null> => {
    const [row] = await db
      .select()
      .from(domainEvents)
      .where(eq(domainEvents.id, id))
      .limit(1);
    return row ?? null;
  },

  /** Counts rows that exhausted their retry budget and are parked in the dead-letter state. */
  countDeadLettered: async (): Promise<number> => {
    const [row] = await db
      .select({ value: count() })
      .from(domainEvents)
      .where(isNotNull(domainEvents.deadLetteredAt));
    return row?.value ?? 0;
  },

  /** Lists dead-lettered rows for operator inspection, newest first. */
  listDeadLettered: async (limit = 50): Promise<DomainEvent[]> =>
    db
      .select()
      .from(domainEvents)
      .where(isNotNull(domainEvents.deadLetteredAt))
      .orderBy(desc(domainEvents.deadLetteredAt))
      .limit(limit),

  /** Clears the dead-letter state and resets attempts so the relay re-claims the row. */
  requeueDeadLettered: async (id: string): Promise<boolean> => {
    const updated = await db
      .update(domainEvents)
      .set({
        deadLetteredAt: null,
        attempts: 0,
        lastError: null,
        lockedAt: null,
        lockedBy: null,
      })
      .where(
        and(eq(domainEvents.id, id), isNotNull(domainEvents.deadLetteredAt)),
      )
      .returning({ id: domainEvents.id });
    return updated.length > 0;
  },
});
