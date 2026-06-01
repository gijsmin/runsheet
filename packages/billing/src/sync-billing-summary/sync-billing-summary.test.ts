import type Stripe from "stripe";
import { describe, expect, it, vi } from "vitest";
import {
  extractExpandedInvoice,
  extractExpandedPaymentMethod,
  extractSafePaymentMethodSummaryFromPaymentMethod,
  stripeTimestampToDate,
  syncWorkspaceBillingSummaryFromStripe,
} from "./sync-billing-summary";

describe("billing summary sync helpers", () => {
  it("recognizes only expanded Stripe objects", () => {
    const paymentMethod = makePaymentMethod({
      brand: "visa",
      last4: "4242",
    });

    expect(extractExpandedPaymentMethod(paymentMethod)).toBe(paymentMethod);
    expect(extractExpandedPaymentMethod("pm_123")).toBeNull();
    expect(extractExpandedPaymentMethod(null)).toBeNull();

    const invoice = {
      id: "in_123",
      object: "invoice",
      next_payment_attempt: 1_779_000_000,
    } as Stripe.Invoice;
    expect(extractExpandedInvoice(invoice)).toBe(invoice);
    expect(extractExpandedInvoice("in_123")).toBeNull();
  });

  it("extracts safe card summaries and ignores non-card payment methods", () => {
    expect(
      extractSafePaymentMethodSummaryFromPaymentMethod(
        makePaymentMethod({
          brand: "mastercard",
          last4: "4444",
          expMonth: 8,
          expYear: 2029,
        }),
      ),
    ).toEqual({
      brand: "mastercard",
      last4: "4444",
      expMonth: 8,
      expYear: 2029,
    });

    expect(
      extractSafePaymentMethodSummaryFromPaymentMethod({
        id: "pm_sepa",
        object: "payment_method",
        type: "sepa_debit",
      } as Stripe.PaymentMethod),
    ).toBeNull();
  });

  it("converts nullable Stripe timestamps to dates", () => {
    expect(stripeTimestampToDate(1_779_000_000)).toEqual(
      new Date("2026-05-17T06:40:00.000Z"),
    );
    expect(stripeTimestampToDate(null)).toBeNull();
  });
});

describe("syncWorkspaceBillingSummaryFromStripe", () => {
  it("no-ops when the local billing row has no Stripe customer", async () => {
    const { deps, stripe, repos } = makeSyncDeps({
      billing: { stripeCustomerId: null, stripeSubscriptionId: null },
    });

    await syncWorkspaceBillingSummaryFromStripe(deps, {
      workspaceId: "workspace-1",
      reason: "manual_refresh",
    });

    expect(stripe.retrieveCustomer).not.toHaveBeenCalled();
    expect(repos.workspaceBilling.updateBillingSummary).not.toHaveBeenCalled();
  });

  it("uses subscription default payment method before customer default", async () => {
    const { deps, repos } = makeSyncDeps({
      customer: makeCustomer({
        email: "billing@example.com",
        defaultPaymentMethod: makePaymentMethod({
          brand: "visa",
          last4: "4242",
        }),
      }),
      subscription: makeSubscription({
        defaultPaymentMethod: makePaymentMethod({
          brand: "mastercard",
          last4: "4444",
          expMonth: 10,
          expYear: 2030,
        }),
        latestInvoice: {
          id: "in_retry",
          object: "invoice",
          next_payment_attempt: 1_779_000_000,
        } as Stripe.Invoice,
      }),
    });

    await syncWorkspaceBillingSummaryFromStripe(deps, {
      workspaceId: "workspace-1",
      reason: "customer_subscription_updated",
    });

    expect(repos.workspaceBilling.updateBillingSummary).toHaveBeenCalledWith(
      expect.objectContaining({
        workspaceId: "workspace-1",
        expectedStripeCustomerId: "cus_sync",
        expectedStripeSubscriptionId: "sub_sync",
        billingEmail: "billing@example.com",
        paymentMethod: {
          brand: "mastercard",
          last4: "4444",
          expMonth: 10,
          expYear: 2030,
        },
        nextPaymentAttemptAt: new Date("2026-05-17T06:40:00.000Z"),
      }),
    );
  });

  it("falls back to the customer default payment method when subscription has none", async () => {
    const { deps, repos } = makeSyncDeps({
      customer: makeCustomer({
        defaultPaymentMethod: makePaymentMethod({
          brand: "visa",
          last4: "4242",
        }),
      }),
      subscription: makeSubscription({ defaultPaymentMethod: null }),
    });

    await syncWorkspaceBillingSummaryFromStripe(deps, {
      workspaceId: "workspace-1",
      reason: "payment_method_attached",
    });

    expect(repos.workspaceBilling.updateBillingSummary).toHaveBeenCalledWith(
      expect.objectContaining({
        paymentMethod: {
          brand: "visa",
          last4: "4242",
          expMonth: null,
          expYear: null,
        },
      }),
    );
  });

  it("preserves an existing inline charge summary when Stripe has no default payment method", async () => {
    const { deps, repos } = makeSyncDeps({
      customer: makeCustomer({ defaultPaymentMethod: null }),
      subscription: makeSubscription({ defaultPaymentMethod: null }),
    });

    await syncWorkspaceBillingSummaryFromStripe(deps, {
      workspaceId: "workspace-1",
      reason: "checkout_session_completed",
    });

    const [update] = vi.mocked(repos.workspaceBilling.updateBillingSummary).mock
      .calls[0] ?? [null];
    expect(update).not.toHaveProperty("paymentMethod");
  });

  it("does not throw when the stale-write guard drops the update", async () => {
    const { deps, repos, logger } = makeSyncDeps({
      updateResult: null,
      customer: makeCustomer({
        defaultPaymentMethod: makePaymentMethod({
          brand: "visa",
          last4: "4242",
        }),
      }),
    });

    await syncWorkspaceBillingSummaryFromStripe(deps, {
      workspaceId: "workspace-1",
      reason: "customer_updated",
    });

    expect(repos.workspaceBilling.updateBillingSummary).toHaveBeenCalled();
    expect(logger.warn).toHaveBeenCalledWith(
      expect.objectContaining({ msg: "billing.summary.sync.stale_write" }),
    );
  });

  it("throws Stripe failures so the outbox can retry", async () => {
    const { deps, stripe } = makeSyncDeps();
    vi.mocked(stripe.retrieveCustomer).mockRejectedValueOnce(
      new Error("Stripe outage"),
    );

    await expect(
      syncWorkspaceBillingSummaryFromStripe(deps, {
        workspaceId: "workspace-1",
        reason: "backfill",
      }),
    ).rejects.toThrow("Stripe outage");
  });
});

const makeSyncDeps = (
  overrides: {
    billing?: {
      stripeCustomerId: string | null;
      stripeSubscriptionId: string | null;
    };
    customer?: Stripe.Customer;
    subscription?: Stripe.Subscription;
    updateResult?: unknown;
  } = {},
) => {
  const billing = {
    workspaceId: "workspace-1",
    stripeCustomerId: "cus_sync",
    stripeSubscriptionId: "sub_sync",
    ...(overrides.billing ?? {}),
  };
  const stripe = {
    retrieveCustomer: vi.fn(async () => overrides.customer ?? makeCustomer()),
    retrieveSubscription: vi.fn(
      async () => overrides.subscription ?? makeSubscription(),
    ),
  };
  const repos = {
    workspaceBilling: {
      findByWorkspaceId: vi.fn(async () => billing),
      findByStripeCustomerId: vi.fn(async () => billing),
      findByStripeSubscriptionId: vi.fn(async () => billing),
      updateBillingSummary: vi.fn(async () =>
        overrides.updateResult === undefined ? billing : overrides.updateResult,
      ),
    },
  };
  const logger = {
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  };

  return {
    deps: { stripe, repos, logger } as never,
    stripe,
    repos,
    logger,
  };
};

const makeCustomer = (
  overrides: {
    email?: string | null;
    defaultPaymentMethod?: Stripe.PaymentMethod | string | null;
  } = {},
): Stripe.Customer =>
  ({
    id: "cus_sync",
    object: "customer",
    email: overrides.email ?? "owner@example.com",
    invoice_settings: {
      default_payment_method: overrides.defaultPaymentMethod ?? null,
    },
  }) as Stripe.Customer;

const makeSubscription = (
  overrides: {
    defaultPaymentMethod?: Stripe.PaymentMethod | string | null;
    latestInvoice?: Stripe.Invoice | string | null;
  } = {},
): Stripe.Subscription =>
  ({
    id: "sub_sync",
    object: "subscription",
    customer: "cus_sync",
    default_payment_method: overrides.defaultPaymentMethod ?? null,
    latest_invoice: overrides.latestInvoice ?? null,
  }) as Stripe.Subscription;

const makePaymentMethod = (input: {
  brand: string;
  last4: string;
  expMonth?: number | null;
  expYear?: number | null;
}): Stripe.PaymentMethod =>
  ({
    id: "pm_safe",
    object: "payment_method",
    type: "card",
    card: {
      brand: input.brand,
      last4: input.last4,
      exp_month: input.expMonth ?? null,
      exp_year: input.expYear ?? null,
    },
  }) as Stripe.PaymentMethod;
