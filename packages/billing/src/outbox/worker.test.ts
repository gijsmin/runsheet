import type { BillingActionOutbox } from "@runsheet/database";
import type Stripe from "stripe";
import { describe, expect, it, vi } from "vitest";
import { computeBillingOutboxNextRetryAt } from "./retry";
import { runOutboxOnce } from "./worker";

describe("billing action outbox worker", () => {
  it("computes the documented backoff schedule", () => {
    const now = new Date("2026-05-20T10:00:00.000Z");

    expect(computeBillingOutboxNextRetryAt(1, now)).toEqual(
      new Date("2026-05-20T10:00:30.000Z"),
    );
    expect(computeBillingOutboxNextRetryAt(2, now)).toEqual(
      new Date("2026-05-20T10:02:00.000Z"),
    );
    expect(computeBillingOutboxNextRetryAt(6, now)).toEqual(
      new Date("2026-05-21T10:00:00.000Z"),
    );
  });

  it("cancels a current Stripe subscription and marks the row processed", async () => {
    const now = new Date("2026-05-20T10:00:00.000Z");
    const row = makeRow();
    const { ctx, repos, billingStripe } = makeWorkerContext({
      rows: [row],
      billing: {
        stripeSubscriptionId: row.stripeSubscriptionId,
        cancelAtPeriodEnd: false,
      },
    });
    vi.mocked(billingStripe.setSubscriptionCancelAtPeriodEnd).mockResolvedValue(
      makeStripeSubscription(),
    );

    const result = await runOutboxOnce(ctx, {
      workerId: "worker-1",
      now: () => now,
    });

    expect(result.processed).toBe(1);
    expect(billingStripe.setSubscriptionCancelAtPeriodEnd).toHaveBeenCalledWith(
      {
        subscriptionId: row.stripeSubscriptionId,
        cancelAtPeriodEnd: true,
      },
      { idempotencyKey: `billing:cancel-at-period-end:${row.id}` },
    );
    expect(
      repos.workspaceBilling.setCancelAtPeriodEndFromStripe,
    ).toHaveBeenCalledWith({
      workspaceId: row.workspaceId,
      cancelAtPeriodEnd: true,
      currentPeriodEnd: new Date("2026-06-20T10:00:00.000Z"),
    });
    expect(repos.billingActionOutbox.markProcessed).toHaveBeenCalledWith({
      id: row.id,
      processedAt: now,
      expectedLockedBy: "worker-1",
    });
  });

  it("logs lease_lost and does not error when the lease was reclaimed mid-send", async () => {
    const now = new Date("2026-05-20T10:00:00.000Z");
    const row = makeRow();
    const { ctx, repos, billingStripe, logger } = makeWorkerContext({
      rows: [row],
      billing: {
        stripeSubscriptionId: row.stripeSubscriptionId,
        cancelAtPeriodEnd: false,
      },
    });
    vi.mocked(billingStripe.setSubscriptionCancelAtPeriodEnd).mockResolvedValue(
      makeStripeSubscription(),
    );
    // Lease was stolen: the gated update matches zero rows.
    repos.billingActionOutbox.markProcessed.mockResolvedValue(false);

    const result = await runOutboxOnce(ctx, {
      workerId: "worker-1",
      logger: logger as never,
      now: () => now,
    });

    expect(result.processed).toBe(1);
    expect(logger.warn).toHaveBeenCalledWith(
      expect.objectContaining({ msg: "billing.outbox.lease_lost" }),
    );
  });

  it("marks no-subscription rows processed without calling Stripe", async () => {
    const row = makeRow();
    const { ctx, repos, billingStripe } = makeWorkerContext({
      rows: [row],
      billing: {
        stripeSubscriptionId: null,
        cancelAtPeriodEnd: false,
      },
    });

    const result = await runOutboxOnce(ctx, { workerId: "worker-1" });

    expect(result.processed).toBe(1);
    expect(
      billingStripe.setSubscriptionCancelAtPeriodEnd,
    ).not.toHaveBeenCalled();
    expect(repos.billingActionOutbox.markProcessed).toHaveBeenCalledWith(
      expect.objectContaining({ id: row.id }),
    );
  });

  it("runs billing summary sync rows through the outbox dispatch", async () => {
    const row = makeRow({
      actionType: "sync_billing_summary",
      payload: { reason: "backfill" },
    });
    const { ctx, repos, billingStripe } = makeWorkerContext({
      rows: [row],
      billing: {
        stripeCustomerId: "cus_unit_123",
        stripeSubscriptionId: "sub_unit_123",
        cancelAtPeriodEnd: false,
      },
    });
    vi.mocked(billingStripe.retrieveCustomer).mockResolvedValue({
      id: "cus_unit_123",
      object: "customer",
      email: "billing@example.com",
      invoice_settings: {
        default_payment_method: {
          id: "pm_unit_123",
          object: "payment_method",
          type: "card",
          card: {
            brand: "visa",
            last4: "4242",
          },
        },
      },
    } as Stripe.Customer);
    vi.mocked(billingStripe.retrieveSubscription).mockResolvedValue({
      id: "sub_unit_123",
      object: "subscription",
      default_payment_method: null,
      latest_invoice: null,
    } as Stripe.Subscription);

    const result = await runOutboxOnce(ctx, { workerId: "worker-1" });

    expect(result.processed).toBe(1);
    expect(repos.workspaceBilling.updateBillingSummary).toHaveBeenCalledWith(
      expect.objectContaining({
        workspaceId: row.workspaceId,
        expectedStripeCustomerId: "cus_unit_123",
        expectedStripeSubscriptionId: "sub_unit_123",
        billingEmail: "billing@example.com",
        paymentMethod: {
          brand: "visa",
          last4: "4242",
          expMonth: null,
          expYear: null,
        },
      }),
    );
    expect(repos.billingActionOutbox.markProcessed).toHaveBeenCalledWith(
      expect.objectContaining({ id: row.id }),
    );
  });

  it("marks already-canceling subscriptions processed without re-calling Stripe", async () => {
    const row = makeRow();
    const { ctx, repos, billingStripe } = makeWorkerContext({
      rows: [row],
      billing: {
        stripeSubscriptionId: row.stripeSubscriptionId,
        cancelAtPeriodEnd: true,
      },
    });

    const result = await runOutboxOnce(ctx, { workerId: "worker-1" });

    expect(result.processed).toBe(1);
    expect(
      billingStripe.setSubscriptionCancelAtPeriodEnd,
    ).not.toHaveBeenCalled();
    expect(repos.billingActionOutbox.markProcessed).toHaveBeenCalledWith(
      expect.objectContaining({ id: row.id }),
    );
  });

  it("marks disappeared Stripe subscriptions processed as a no-op", async () => {
    const row = makeRow();
    const { ctx, repos, billingStripe, logger } = makeWorkerContext({
      rows: [row],
      billing: {
        stripeSubscriptionId: row.stripeSubscriptionId,
        cancelAtPeriodEnd: false,
      },
    });
    vi.mocked(billingStripe.setSubscriptionCancelAtPeriodEnd).mockRejectedValue(
      Object.assign(new Error("No such subscription: sub_secret_123"), {
        code: "resource_missing",
        param: "subscription",
      }),
    );

    const result = await runOutboxOnce(ctx, {
      workerId: "worker-1",
      logger: logger as never,
    });

    expect(result.processed).toBe(1);
    expect(repos.billingActionOutbox.markProcessed).toHaveBeenCalledWith(
      expect.objectContaining({ id: row.id }),
    );
    expect(repos.billingActionOutbox.markFailed).not.toHaveBeenCalled();
    expect(logger.info).toHaveBeenCalledWith(
      expect.objectContaining({
        msg: "billing.outbox.noop",
        reason: "stripe_subscription_missing",
      }),
    );
  });

  it("marks Stripe failures failed with backoff and redacted error text", async () => {
    const now = new Date("2026-05-20T10:00:00.000Z");
    const row = makeRow({ attempts: 0 });
    const { ctx, repos, billingStripe } = makeWorkerContext({
      rows: [row],
      billing: {
        stripeSubscriptionId: row.stripeSubscriptionId,
        cancelAtPeriodEnd: false,
      },
    });
    vi.mocked(billingStripe.setSubscriptionCancelAtPeriodEnd).mockRejectedValue(
      new Error(
        "Stripe outage for sub_secret_123 at https://billing.stripe.com/p/test",
      ),
    );

    const result = await runOutboxOnce(ctx, {
      workerId: "worker-1",
      now: () => now,
    });

    expect(result.failed).toBe(1);
    expect(repos.billingActionOutbox.markFailed).toHaveBeenCalledWith({
      id: row.id,
      attempts: 1,
      nextRetryAt: new Date("2026-05-20T10:00:30.000Z"),
      lastErrorRedacted:
        "Error: Stripe outage for [redacted_id] at [redacted_url]",
      updatedAt: now,
      expectedLockedBy: "worker-1",
    });
  });

  it("logs lease_lost instead of failed when the failure settle loses its lease", async () => {
    const now = new Date("2026-05-20T10:00:00.000Z");
    const row = makeRow({ attempts: 0 });
    const { ctx, repos, billingStripe, logger } = makeWorkerContext({
      rows: [row],
      billing: {
        stripeSubscriptionId: row.stripeSubscriptionId,
        cancelAtPeriodEnd: false,
      },
    });
    vi.mocked(billingStripe.setSubscriptionCancelAtPeriodEnd).mockRejectedValue(
      new Error("temporary Stripe failure"),
    );
    repos.billingActionOutbox.markFailed.mockResolvedValue(false);

    const result = await runOutboxOnce(ctx, {
      workerId: "worker-1",
      logger: logger as never,
      now: () => now,
    });

    expect(result.failed).toBe(1);
    expect(logger.warn).toHaveBeenCalledWith(
      expect.objectContaining({ msg: "billing.outbox.lease_lost" }),
    );
    expect(logger.warn).not.toHaveBeenCalledWith(
      expect.objectContaining({ msg: "billing.outbox.failed" }),
    );
  });

  it("marks exhausted rows exhausted and emits the structured exhausted log", async () => {
    const now = new Date("2026-05-20T10:00:00.000Z");
    const row = makeRow({ attempts: 5 });
    const { ctx, repos, billingStripe, logger } = makeWorkerContext({
      rows: [row],
      billing: {
        stripeSubscriptionId: row.stripeSubscriptionId,
        cancelAtPeriodEnd: false,
      },
    });
    vi.mocked(billingStripe.setSubscriptionCancelAtPeriodEnd).mockRejectedValue(
      new Error("temporary Stripe failure"),
    );

    const result = await runOutboxOnce(ctx, {
      workerId: "worker-1",
      maxAttempts: 6,
      logger: logger as never,
      now: () => now,
    });

    expect(result.exhausted).toBe(1);
    expect(repos.billingActionOutbox.markExhausted).toHaveBeenCalledWith({
      id: row.id,
      attempts: 6,
      lastErrorRedacted: "Error: temporary Stripe failure",
      updatedAt: now,
      expectedLockedBy: "worker-1",
    });
    expect(repos.billingActionOutbox.markFailed).not.toHaveBeenCalled();
    expect(logger.error).toHaveBeenCalledWith(
      expect.objectContaining({
        msg: "billing.outbox.exhausted",
        workspace_id: row.workspaceId,
        action_type: row.actionType,
      }),
    );
  });

  it("logs lease_lost instead of exhausted when the exhausted settle loses its lease", async () => {
    const now = new Date("2026-05-20T10:00:00.000Z");
    const row = makeRow({ attempts: 5 });
    const { ctx, repos, billingStripe, logger } = makeWorkerContext({
      rows: [row],
      billing: {
        stripeSubscriptionId: row.stripeSubscriptionId,
        cancelAtPeriodEnd: false,
      },
    });
    vi.mocked(billingStripe.setSubscriptionCancelAtPeriodEnd).mockRejectedValue(
      new Error("temporary Stripe failure"),
    );
    repos.billingActionOutbox.markExhausted.mockResolvedValue(false);

    const result = await runOutboxOnce(ctx, {
      workerId: "worker-1",
      maxAttempts: 6,
      logger: logger as never,
      now: () => now,
    });

    expect(result.exhausted).toBe(1);
    expect(logger.warn).toHaveBeenCalledWith(
      expect.objectContaining({ msg: "billing.outbox.lease_lost" }),
    );
    expect(logger.error).not.toHaveBeenCalledWith(
      expect.objectContaining({ msg: "billing.outbox.exhausted" }),
    );
  });
});

const makeWorkerContext = (args: {
  rows: BillingActionOutbox[];
  billing: {
    stripeCustomerId?: string | null;
    stripeSubscriptionId: string | null;
    cancelAtPeriodEnd: boolean;
  } | null;
}) => {
  const repos = {
    billingActionOutbox: {
      listStaleProcessingForUpdate: vi.fn(async () => []),
      claimDue: vi.fn(async () => args.rows),
      markProcessed: vi.fn(async () => true),
      markFailed: vi.fn(async () => true),
      markExhausted: vi.fn(async () => true),
    },
    workspaceBilling: {
      findByWorkspaceId: vi.fn(async () =>
        args.billing
          ? {
              workspaceId: "workspace-1",
              stripeCustomerId: args.billing.stripeCustomerId ?? null,
              stripeSubscriptionId: args.billing.stripeSubscriptionId,
              cancelAtPeriodEnd: args.billing.cancelAtPeriodEnd,
            }
          : null,
      ),
      setCancelAtPeriodEndFromStripe: vi.fn(async () => ({})),
      findByStripeCustomerId: vi.fn(async () => null),
      findByStripeSubscriptionId: vi.fn(async () => null),
      updateBillingSummary: vi.fn(async () => ({})),
    },
  };
  const billingStripe = {
    setSubscriptionCancelAtPeriodEnd: vi.fn(),
    retrieveCustomer: vi.fn(),
    retrieveSubscription: vi.fn(),
  };
  const logger = {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  };
  const ctx = {
    repos,
    billingStripe,
    db: {
      transaction: async (
        callback: (input: { repos: typeof repos }) => Promise<unknown>,
      ) => callback({ repos }),
    },
  };

  return { ctx: ctx as never, repos, billingStripe, logger };
};

const makeRow = (
  overrides: Partial<BillingActionOutbox> = {},
): BillingActionOutbox => ({
  id: "outbox-1",
  workspaceId: "workspace-1",
  actionType: "cancel_subscription_at_period_end",
  payload: {},
  stripeSubscriptionId: "sub_unit_123",
  status: "processing",
  attempts: 0,
  nextRetryAt: new Date("2026-05-20T10:00:00.000Z"),
  lockedAt: new Date("2026-05-20T10:00:00.000Z"),
  lockedBy: "worker-1",
  lastErrorRedacted: null,
  createdAt: new Date("2026-05-20T09:00:00.000Z"),
  updatedAt: new Date("2026-05-20T10:00:00.000Z"),
  processedAt: null,
  ...overrides,
});

const makeStripeSubscription = (): Stripe.Subscription =>
  ({
    id: "sub_unit_123",
    object: "subscription",
    cancel_at_period_end: true,
    items: {
      data: [
        {
          current_period_end: Date.parse("2026-06-20T10:00:00.000Z") / 1000,
        },
      ],
    },
  }) as unknown as Stripe.Subscription;
