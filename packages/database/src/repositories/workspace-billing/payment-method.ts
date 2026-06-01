import { and, eq, sql } from "drizzle-orm";
import { throwRepoInvariant } from "../../errors";
import {
  type WorkspaceBilling,
  workspaceBilling,
} from "../../schema/workspace-billing";
import type { DbClient } from "../../types";
import type { UpdateBillingSummaryInput } from "./types";

/** Builds workspace billing payment-method and invoice summary repository methods. */
export const createWorkspaceBillingPaymentMethodRepository = (
  db: DbClient,
) => ({
  /** Writes the safe display-only billing snapshot with a Stripe stale-write guard. */
  updateBillingSummary: (
    args: UpdateBillingSummaryInput,
  ): Promise<WorkspaceBilling | null> => {
    const syncedAt = args.syncedAt ?? new Date();
    const setValues: Partial<WorkspaceBilling> = {
      billingSummarySyncedAt: syncedAt,
      updatedAt: syncedAt,
    };

    if (args.billingEmail !== undefined) {
      setValues.billingEmail = normalizeNullableText(args.billingEmail);
    }
    if (args.nextPaymentAttemptAt !== undefined) {
      setValues.nextPaymentAttemptAt = args.nextPaymentAttemptAt;
    }
    if (args.paymentMethod !== undefined) {
      if (args.paymentMethod === null) {
        Object.assign(setValues, nullPaymentMethodColumns());
      } else {
        const error = getPaymentMethodSummaryError(args.paymentMethod);
        if (error) return Promise.reject(error);
        Object.assign(setValues, {
          paymentMethodBrand: args.paymentMethod.brand.trim(),
          paymentMethodLast4: args.paymentMethod.last4.trim(),
          paymentMethodExpMonth: args.paymentMethod.expMonth ?? null,
          paymentMethodExpYear: args.paymentMethod.expYear ?? null,
        });
      }
    }

    return db
      .update(workspaceBilling)
      .set(setValues)
      .where(
        and(
          eq(workspaceBilling.workspaceId, args.workspaceId),
          eq(workspaceBilling.stripeCustomerId, args.expectedStripeCustomerId),
          sql`${workspaceBilling.stripeSubscriptionId} IS NOT DISTINCT FROM ${args.expectedStripeSubscriptionId}`,
        ),
      )
      .returning()
      .then(([row]) => row ?? null);
  },

  /** Soft-updates billing email when Stripe supplies a non-empty address. */
  updateBillingEmail: (args: {
    workspaceId: string;
    billingEmail: string | null | undefined;
    updatedAt?: Date;
  }): Promise<WorkspaceBilling | null> => {
    const billingEmail = normalizeNullableText(args.billingEmail);
    if (!billingEmail) return Promise.resolve(null);
    const updatedAt = args.updatedAt ?? new Date();
    return db
      .update(workspaceBilling)
      .set({
        billingEmail,
        billingSummarySyncedAt: updatedAt,
        updatedAt,
      })
      .where(
        and(
          eq(workspaceBilling.workspaceId, args.workspaceId),
          sql`${workspaceBilling.billingEmail} IS DISTINCT FROM ${billingEmail}`,
        ),
      )
      .returning()
      .then(([row]) => row ?? null);
  },

  /** Writes a safe card payment-method summary from an inline Stripe payload. */
  updatePaymentMethodSummary: (args: {
    workspaceId: string;
    brand: string;
    last4: string;
    expMonth?: number | null;
    expYear?: number | null;
    syncedAt?: Date;
  }): Promise<WorkspaceBilling> => {
    const error = getPaymentMethodSummaryError(args);
    if (error) return Promise.reject(error);
    const syncedAt = args.syncedAt ?? new Date();
    return db
      .update(workspaceBilling)
      .set({
        paymentMethodBrand: args.brand.trim(),
        paymentMethodLast4: args.last4.trim(),
        paymentMethodExpMonth: args.expMonth ?? null,
        paymentMethodExpYear: args.expYear ?? null,
        billingSummarySyncedAt: syncedAt,
        updatedAt: syncedAt,
      })
      .where(eq(workspaceBilling.workspaceId, args.workspaceId))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "workspaceBilling",
            "updatePaymentMethodSummary",
            "update returned no rows",
          );
        }
        return row;
      });
  },

  /** Updates the persisted next Stripe payment retry timestamp. */
  updateNextPaymentAttemptAt: (args: {
    workspaceId: string;
    nextPaymentAttemptAt: Date;
    updatedAt?: Date;
  }): Promise<WorkspaceBilling> => {
    const updatedAt = args.updatedAt ?? new Date();
    return db
      .update(workspaceBilling)
      .set({
        nextPaymentAttemptAt: args.nextPaymentAttemptAt,
        billingSummarySyncedAt: updatedAt,
        updatedAt,
      })
      .where(eq(workspaceBilling.workspaceId, args.workspaceId))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "workspaceBilling",
            "updateNextPaymentAttemptAt",
            "update returned no rows",
          );
        }
        return row;
      });
  },

  /** Clears the persisted next Stripe payment retry timestamp. */
  clearNextPaymentAttemptAt: (args: {
    workspaceId: string;
    updatedAt?: Date;
  }): Promise<WorkspaceBilling> => {
    const updatedAt = args.updatedAt ?? new Date();
    return db
      .update(workspaceBilling)
      .set({
        nextPaymentAttemptAt: null,
        billingSummarySyncedAt: updatedAt,
        updatedAt,
      })
      .where(eq(workspaceBilling.workspaceId, args.workspaceId))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "workspaceBilling",
            "clearNextPaymentAttemptAt",
            "update returned no rows",
          );
        }
        return row;
      });
  },

  /** Clears only payment-method summary fields; billing email is retained. */
  clearPaymentMethodSummary: (args: {
    workspaceId: string;
    syncedAt?: Date;
  }): Promise<WorkspaceBilling> => {
    const syncedAt = args.syncedAt ?? new Date();
    return db
      .update(workspaceBilling)
      .set({
        ...nullPaymentMethodColumns(),
        billingSummarySyncedAt: syncedAt,
        updatedAt: syncedAt,
      })
      .where(eq(workspaceBilling.workspaceId, args.workspaceId))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "workspaceBilling",
            "clearPaymentMethodSummary",
            "update returned no rows",
          );
        }
        return row;
      });
  },
});

const normalizeNullableText = (
  value: string | null | undefined,
): string | null => {
  if (value === null || value === undefined) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};

const getPaymentMethodSummaryError = (input: {
  brand: string;
  last4: string;
}): Error | null => {
  if (input.brand.trim().length === 0 || input.last4.trim().length === 0) {
    return new Error("Payment method brand and last4 are required");
  }
  return null;
};

const nullPaymentMethodColumns = (): Pick<
  WorkspaceBilling,
  | "paymentMethodBrand"
  | "paymentMethodLast4"
  | "paymentMethodExpMonth"
  | "paymentMethodExpYear"
> => ({
  paymentMethodBrand: null,
  paymentMethodLast4: null,
  paymentMethodExpMonth: null,
  paymentMethodExpYear: null,
});
