import { eq, sql } from "drizzle-orm";
import { throwRepoInvariant } from "../errors";
import {
  type NewStripeEvent,
  type StripeEvent,
  stripeEvents,
} from "../schema/stripe-events";
import type { DbClient } from "../types";

export type StripeEventsRepository = ReturnType<
  typeof createStripeEventsRepository
>;

export type CreateStripeEventInput = Pick<
  NewStripeEvent,
  "stripeEventId" | "eventType"
>;

/** Repository factory for the `stripe_events` table. */
export const createStripeEventsRepository = (db: DbClient) => ({
  /** Inserts a pending webhook idempotency row. */
  createPending: (input: CreateStripeEventInput): Promise<StripeEvent> =>
    db
      .insert(stripeEvents)
      .values({
        stripeEventId: input.stripeEventId,
        eventType: input.eventType,
        processingStatus: "pending",
      })
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "stripeEvents",
            "createPending",
            "insert returned no rows",
          );
        }
        return row;
      }),

  /** Inserts a pending webhook idempotency row, returning null when it already exists. */
  insertPendingOrIgnore: (
    input: CreateStripeEventInput,
  ): Promise<StripeEvent | null> =>
    db
      .insert(stripeEvents)
      .values({
        stripeEventId: input.stripeEventId,
        eventType: input.eventType,
        processingStatus: "pending",
      })
      .onConflictDoNothing({ target: stripeEvents.stripeEventId })
      .returning()
      .then(([row]) => row ?? null),

  /** Finds a webhook idempotency row by the Stripe event id. */
  findByStripeEventId: (stripeEventId: string): Promise<StripeEvent | null> =>
    db
      .select()
      .from(stripeEvents)
      .where(eq(stripeEvents.stripeEventId, stripeEventId))
      .limit(1)
      .then(([row]) => row ?? null),

  /** Finds a webhook idempotency row by the Stripe event id and locks it. */
  findByStripeEventIdForUpdate: (
    stripeEventId: string,
  ): Promise<StripeEvent | null> =>
    db
      .select()
      .from(stripeEvents)
      .where(eq(stripeEvents.stripeEventId, stripeEventId))
      .limit(1)
      .for("update")
      .then(([row]) => row ?? null),

  /** Resets a failed webhook event so Stripe retry processing can run again. */
  resetFailedToPending: (stripeEventId: string): Promise<StripeEvent> =>
    db
      .update(stripeEvents)
      .set({
        processingStatus: "pending",
        processedAt: null,
        errorMessageRedacted: null,
      })
      .where(eq(stripeEvents.stripeEventId, stripeEventId))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "stripeEvents",
            "resetFailedToPending",
            "update returned no rows",
          );
        }
        return row;
      }),

  /** Marks a webhook event processed after all side effects have succeeded. */
  markProcessed: (args: {
    stripeEventId: string;
    processedAt?: Date;
  }): Promise<StripeEvent> =>
    db
      .update(stripeEvents)
      .set({
        processingStatus: "processed",
        processedAt: args.processedAt ?? new Date(),
        errorMessageRedacted: null,
      })
      .where(eq(stripeEvents.stripeEventId, args.stripeEventId))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "stripeEvents",
            "markProcessed",
            "update returned no rows",
          );
        }
        return row;
      }),

  /** Marks a webhook event failed with a redacted, operator-safe error string. */
  markFailed: (args: {
    stripeEventId: string;
    eventType: string;
    errorMessageRedacted: string;
  }): Promise<StripeEvent> =>
    db
      .insert(stripeEvents)
      .values({
        stripeEventId: args.stripeEventId,
        eventType: args.eventType,
        processingStatus: "failed",
        errorMessageRedacted: args.errorMessageRedacted,
        processedAt: null,
      })
      .onConflictDoUpdate({
        target: stripeEvents.stripeEventId,
        set: {
          eventType: args.eventType,
          processingStatus: "failed",
          errorMessageRedacted: args.errorMessageRedacted,
          processedAt: null,
        },
      })
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "stripeEvents",
            "markFailed",
            "upsert returned no rows",
          );
        }
        return row;
      }),

  /** Acquires a transaction-scoped advisory lock for this Stripe event id. */
  acquireProcessingLock: async (stripeEventId: string): Promise<void> => {
    await db.execute(
      sql`SELECT pg_advisory_xact_lock(hashtextextended(${stripeEventId}, 0))`,
    );
  },

  /** Attempts to acquire a transaction-scoped advisory lock for this Stripe event id. */
  tryAcquireProcessingLock: async (stripeEventId: string): Promise<boolean> => {
    const rows = (await db.execute(
      sql`SELECT pg_try_advisory_xact_lock(hashtextextended(${stripeEventId}, 0)) AS locked`,
    )) as unknown as Array<{ locked: boolean }>;
    return rows[0]?.locked === true;
  },
});
