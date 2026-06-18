import { and, eq, isNull, lte, or } from "drizzle-orm";
import type { BillingSubscriptionStatus } from "../../enums";
import { throwRepoInvariant } from "../../errors";
import {
  type WorkspaceBilling,
  workspaceBilling,
} from "../../schema/workspace-billing";
import type { DbClient } from "../../types";
import type {
  CreateFreeWorkspaceBillingInput,
  SetPendingPlanChangeInput,
  SyncStripeSubscriptionInput,
} from "./types";

/** Builds workspace billing subscription-state repository methods. */
export const createWorkspaceBillingSubscriptionRepository = (db: DbClient) => ({
  /** Inserts the default Free billing row for a new workspace. */
  createFreeForWorkspace: (
    input: CreateFreeWorkspaceBillingInput,
  ): Promise<WorkspaceBilling> =>
    db
      .insert(workspaceBilling)
      .values({
        workspaceId: input.workspaceId,
        planKey: "free",
        subscriptionStatus: "free",
      })
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "workspaceBilling",
            "createFreeForWorkspace",
            "insert returned no rows",
          );
        }
        return row;
      }),

  /** Ensures a Free billing row exists; returns the inserted row or the existing row. */
  ensureFreeForWorkspace: async (
    input: CreateFreeWorkspaceBillingInput,
  ): Promise<WorkspaceBilling> => {
    const inserted = await db
      .insert(workspaceBilling)
      .values({
        workspaceId: input.workspaceId,
        planKey: "free",
        subscriptionStatus: "free",
      })
      .onConflictDoNothing({ target: workspaceBilling.workspaceId })
      .returning();
    if (inserted[0]) return inserted[0];
    const existing = await db
      .select()
      .from(workspaceBilling)
      .where(eq(workspaceBilling.workspaceId, input.workspaceId))
      .limit(1)
      .then(([row]) => row ?? null);
    if (!existing) {
      return throwRepoInvariant(
        "workspaceBilling",
        "ensureFreeForWorkspace",
        "no inserted or existing row",
      );
    }
    return existing;
  },

  /** Finds billing state by workspace id; returns null when missing. */
  findByWorkspaceId: (workspaceId: string): Promise<WorkspaceBilling | null> =>
    db
      .select()
      .from(workspaceBilling)
      .where(eq(workspaceBilling.workspaceId, workspaceId))
      .limit(1)
      .then(([row]) => row ?? null),

  /** Finds billing state by workspace id and locks it for the current transaction. */
  findByWorkspaceIdForUpdate: (
    workspaceId: string,
  ): Promise<WorkspaceBilling | null> =>
    db
      .select()
      .from(workspaceBilling)
      .where(eq(workspaceBilling.workspaceId, workspaceId))
      .limit(1)
      .for("update")
      .then(([row]) => row ?? null),

  /** Finds billing state by Stripe customer id without taking a row lock. */
  findByStripeCustomerId: (
    stripeCustomerId: string,
  ): Promise<WorkspaceBilling | null> =>
    db
      .select()
      .from(workspaceBilling)
      .where(eq(workspaceBilling.stripeCustomerId, stripeCustomerId))
      .limit(1)
      .then(([row]) => row ?? null),

  /** Finds billing state by Stripe subscription id without taking a row lock. */
  findByStripeSubscriptionId: (
    stripeSubscriptionId: string,
  ): Promise<WorkspaceBilling | null> =>
    db
      .select()
      .from(workspaceBilling)
      .where(eq(workspaceBilling.stripeSubscriptionId, stripeSubscriptionId))
      .limit(1)
      .then(([row]) => row ?? null),

  /** Finds billing state by Stripe customer id and locks it for the current transaction. */
  findByStripeCustomerIdForUpdate: (
    stripeCustomerId: string,
  ): Promise<WorkspaceBilling | null> =>
    db
      .select()
      .from(workspaceBilling)
      .where(eq(workspaceBilling.stripeCustomerId, stripeCustomerId))
      .limit(1)
      .for("update")
      .then(([row]) => row ?? null),

  /** Finds billing state by Stripe subscription id and locks it for the current transaction. */
  findByStripeSubscriptionIdForUpdate: (
    stripeSubscriptionId: string,
  ): Promise<WorkspaceBilling | null> =>
    db
      .select()
      .from(workspaceBilling)
      .where(eq(workspaceBilling.stripeSubscriptionId, stripeSubscriptionId))
      .limit(1)
      .for("update")
      .then(([row]) => row ?? null),

  /** Persists the Stripe customer id and stamps `updatedAt`. */
  setStripeCustomerId: (args: {
    workspaceId: string;
    stripeCustomerId: string;
    updatedAt?: Date;
  }): Promise<WorkspaceBilling> =>
    db
      .update(workspaceBilling)
      .set({
        stripeCustomerId: args.stripeCustomerId,
        updatedAt: args.updatedAt ?? new Date(),
      })
      .where(eq(workspaceBilling.workspaceId, args.workspaceId))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "workspaceBilling",
            "setStripeCustomerId",
            "update returned no rows",
          );
        }
        return row;
      }),

  /** Persists the Stripe subscription id for paid-state transitions and stamps `updatedAt`. */
  setStripeSubscriptionId: (args: {
    workspaceId: string;
    stripeSubscriptionId: string;
    updatedAt?: Date;
  }): Promise<WorkspaceBilling> =>
    db
      .update(workspaceBilling)
      .set({
        stripeSubscriptionId: args.stripeSubscriptionId,
        subscriptionStatus: "active",
        updatedAt: args.updatedAt ?? new Date(),
      })
      .where(eq(workspaceBilling.workspaceId, args.workspaceId))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "workspaceBilling",
            "setStripeSubscriptionId",
            "update returned no rows",
          );
        }
        return row;
      }),

  /**
   * Synchronizes local billing state from a verified Stripe subscription. When
   * `eventCreatedAt` is supplied (webhook path), an event strictly older than
   * the last applied `last_stripe_event_at` is ignored so a delayed
   * out-of-order webhook cannot overwrite newer subscription state.
   */
  syncStripeSubscription: async (
    args: SyncStripeSubscriptionInput,
  ): Promise<WorkspaceBilling> => {
    const syncedAt = args.syncedAt ?? new Date();
    // Apply when no event has been recorded yet, or the incoming event is not
    // strictly older than the last applied one. `event.created` is
    // second-granular, so equal timestamps (distinct same-second events) still
    // apply; the stripe_events idempotency table dedupes true replays.
    const recencyGuard = args.eventCreatedAt
      ? or(
          isNull(workspaceBilling.lastStripeEventAt),
          lte(workspaceBilling.lastStripeEventAt, args.eventCreatedAt),
        )
      : undefined;
    const [row] = await db
      .update(workspaceBilling)
      .set({
        stripeCustomerId: args.stripeCustomerId,
        stripeSubscriptionId: args.stripeSubscriptionId,
        planKey: args.planKey,
        billingInterval: args.billingInterval,
        subscriptionStatus: args.subscriptionStatus,
        currentPeriodEnd: args.currentPeriodEnd,
        cancelAtPeriodEnd: args.cancelAtPeriodEnd,
        lastSyncedAt: syncedAt,
        updatedAt: syncedAt,
        ...(args.eventCreatedAt
          ? { lastStripeEventAt: args.eventCreatedAt }
          : {}),
        ...(args.clearPending
          ? {
              pendingPlanKey: null,
              pendingInterval: null,
              pendingEffectiveAt: null,
              stripeSubscriptionScheduleId: null,
            }
          : {}),
      })
      .where(
        and(eq(workspaceBilling.workspaceId, args.workspaceId), recencyGuard),
      )
      .returning();
    if (row) return row;

    // No row updated. With a recency guard this means a stale event was
    // skipped — return the existing (newer) row unchanged. Without one, the
    // billing row genuinely does not exist, which is an invariant violation.
    if (args.eventCreatedAt) {
      const [current] = await db
        .select()
        .from(workspaceBilling)
        .where(eq(workspaceBilling.workspaceId, args.workspaceId));
      if (current) return current;
    }
    return throwRepoInvariant(
      "workspaceBilling",
      "syncStripeSubscription",
      "update returned no rows",
    );
  },

  /** Clears paid subscription state after Stripe confirms subscription deletion. */
  downgradeToFreeFromStripe: (args: {
    workspaceId: string;
    syncedAt?: Date;
  }): Promise<WorkspaceBilling> => {
    const syncedAt = args.syncedAt ?? new Date();
    return db
      .update(workspaceBilling)
      .set({
        planKey: "free",
        billingInterval: null,
        stripeSubscriptionId: null,
        subscriptionStatus: "free",
        currentPeriodEnd: null,
        cancelAtPeriodEnd: false,
        pendingPlanKey: null,
        pendingInterval: null,
        pendingEffectiveAt: null,
        stripeSubscriptionScheduleId: null,
        paymentMethodBrand: null,
        paymentMethodLast4: null,
        paymentMethodExpMonth: null,
        paymentMethodExpYear: null,
        nextPaymentAttemptAt: null,
        billingSummarySyncedAt: syncedAt,
        lastSyncedAt: syncedAt,
        updatedAt: syncedAt,
      })
      .where(eq(workspaceBilling.workspaceId, args.workspaceId))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "workspaceBilling",
            "downgradeToFreeFromStripe",
            "update returned no rows",
          );
        }
        return row;
      });
  },

  /** Updates only the subscription status from a trusted Stripe payment event. */
  setSubscriptionStatusFromStripe: (args: {
    workspaceId: string;
    subscriptionStatus: BillingSubscriptionStatus;
    syncedAt?: Date;
  }): Promise<WorkspaceBilling> => {
    const syncedAt = args.syncedAt ?? new Date();
    return db
      .update(workspaceBilling)
      .set({
        subscriptionStatus: args.subscriptionStatus,
        lastSyncedAt: syncedAt,
        updatedAt: syncedAt,
      })
      .where(eq(workspaceBilling.workspaceId, args.workspaceId))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "workspaceBilling",
            "setSubscriptionStatusFromStripe",
            "update returned no rows",
          );
        }
        return row;
      });
  },

  /** Persists a future-effective Stripe Subscription Schedule change. */
  setPendingPlanChange: (
    args: SetPendingPlanChangeInput,
  ): Promise<WorkspaceBilling> => {
    const syncedAt = args.syncedAt ?? new Date();
    return db
      .update(workspaceBilling)
      .set({
        pendingPlanKey: args.pendingPlanKey,
        pendingInterval: args.pendingInterval,
        pendingEffectiveAt: args.pendingEffectiveAt,
        stripeSubscriptionScheduleId: args.stripeSubscriptionScheduleId,
        lastSyncedAt: syncedAt,
        updatedAt: syncedAt,
      })
      .where(eq(workspaceBilling.workspaceId, args.workspaceId))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "workspaceBilling",
            "setPendingPlanChange",
            "update returned no rows",
          );
        }
        return row;
      });
  },

  /** Optimistically updates cancel-at-period-end state after a Stripe mutation succeeds. */
  setCancelAtPeriodEndFromStripe: (args: {
    workspaceId: string;
    cancelAtPeriodEnd: boolean;
    currentPeriodEnd?: Date | null;
    syncedAt?: Date;
  }): Promise<WorkspaceBilling> => {
    const syncedAt = args.syncedAt ?? new Date();
    return db
      .update(workspaceBilling)
      .set({
        cancelAtPeriodEnd: args.cancelAtPeriodEnd,
        currentPeriodEnd: args.currentPeriodEnd ?? undefined,
        lastSyncedAt: syncedAt,
        updatedAt: syncedAt,
      })
      .where(eq(workspaceBilling.workspaceId, args.workspaceId))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "workspaceBilling",
            "setCancelAtPeriodEndFromStripe",
            "update returned no rows",
          );
        }
        return row;
      });
  },
});
