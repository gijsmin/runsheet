import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";
import { workspaces } from "../schema/workspaces";
import { describeRepository } from "../test/helpers/repository-db";

describeRepository("workspaceBilling repository summary fields", (ctx) => {
  it("ignores null and empty billing email updates", async () => {
    const billing = await insertBillingRow();

    await expect(
      ctx.repos.workspaceBilling.updateBillingEmail({
        workspaceId: billing.workspaceId,
        billingEmail: null,
      }),
    ).resolves.toBeNull();
    await expect(
      ctx.repos.workspaceBilling.updateBillingEmail({
        workspaceId: billing.workspaceId,
        billingEmail: "   ",
      }),
    ).resolves.toBeNull();

    const afterIgnored = await ctx.repos.workspaceBilling.findByWorkspaceId(
      billing.workspaceId,
    );
    expect(afterIgnored?.billingEmail).toBeNull();

    const updated = await ctx.repos.workspaceBilling.updateBillingEmail({
      workspaceId: billing.workspaceId,
      billingEmail: "billing@example.com",
      updatedAt: new Date("2026-05-21T10:00:00.000Z"),
    });
    expect(updated?.billingEmail).toBe("billing@example.com");
    await expect(
      ctx.repos.workspaceBilling.updateBillingEmail({
        workspaceId: billing.workspaceId,
        billingEmail: "billing@example.com",
      }),
    ).resolves.toBeNull();
  });

  it("requires brand and last4 for payment summary writes", async () => {
    const billing = await insertBillingRow();

    await expect(
      ctx.repos.workspaceBilling.updatePaymentMethodSummary({
        workspaceId: billing.workspaceId,
        brand: "",
        last4: "4242",
      }),
    ).rejects.toThrow("brand and last4 are required");
    await expect(
      ctx.repos.workspaceBilling.updatePaymentMethodSummary({
        workspaceId: billing.workspaceId,
        brand: "visa",
        last4: " ",
      }),
    ).rejects.toThrow("brand and last4 are required");
  });

  it("clears payment method and retry fields without clearing billing email", async () => {
    const billing = await insertBillingRow();
    const syncedAt = new Date("2026-05-21T10:00:00.000Z");
    await ctx.repos.workspaceBilling.updateBillingSummary({
      workspaceId: billing.workspaceId,
      expectedStripeCustomerId: "cus_repo",
      expectedStripeSubscriptionId: "sub_repo",
      billingEmail: "billing@example.com",
      paymentMethod: {
        brand: "visa",
        last4: "4242",
        expMonth: 12,
        expYear: 2030,
      },
      nextPaymentAttemptAt: new Date("2026-05-22T10:00:00.000Z"),
      syncedAt,
    });

    await ctx.repos.workspaceBilling.clearPaymentMethodSummary({
      workspaceId: billing.workspaceId,
      syncedAt: new Date("2026-05-21T11:00:00.000Z"),
    });
    await ctx.repos.workspaceBilling.clearNextPaymentAttemptAt({
      workspaceId: billing.workspaceId,
      updatedAt: new Date("2026-05-21T11:00:00.000Z"),
    });

    const afterClear = await ctx.repos.workspaceBilling.findByWorkspaceId(
      billing.workspaceId,
    );
    expect(afterClear).toMatchObject({
      billingEmail: "billing@example.com",
      paymentMethodBrand: null,
      paymentMethodLast4: null,
      paymentMethodExpMonth: null,
      paymentMethodExpYear: null,
      nextPaymentAttemptAt: null,
    });
  });

  it("applies stale-write guard when updating the full billing summary", async () => {
    const billing = await insertBillingRow();

    await expect(
      ctx.repos.workspaceBilling.updateBillingSummary({
        workspaceId: billing.workspaceId,
        expectedStripeCustomerId: "cus_other",
        expectedStripeSubscriptionId: "sub_repo",
        billingEmail: "stale@example.com",
        paymentMethod: { brand: "visa", last4: "4242" },
        nextPaymentAttemptAt: null,
        syncedAt: new Date("2026-05-21T10:00:00.000Z"),
      }),
    ).resolves.toBeNull();

    const unchanged = await ctx.repos.workspaceBilling.findByWorkspaceId(
      billing.workspaceId,
    );
    expect(unchanged?.billingEmail).toBeNull();

    const syncedAt = new Date("2026-05-21T10:05:00.000Z");
    const updated = await ctx.repos.workspaceBilling.updateBillingSummary({
      workspaceId: billing.workspaceId,
      expectedStripeCustomerId: "cus_repo",
      expectedStripeSubscriptionId: "sub_repo",
      billingEmail: "fresh@example.com",
      paymentMethod: { brand: "mastercard", last4: "4444" },
      nextPaymentAttemptAt: null,
      syncedAt,
    });

    expect(updated).toMatchObject({
      billingEmail: "fresh@example.com",
      paymentMethodBrand: "mastercard",
      paymentMethodLast4: "4444",
      billingSummarySyncedAt: syncedAt,
      updatedAt: syncedAt,
    });
  });

  const insertBillingRow = async () => {
    const [workspace] = await ctx.db
      .insert(workspaces)
      .values({
        name: "Billing Summary Repo",
        slug: `billing-summary-repo-${randomUUID()}`,
      })
      .returning();
    if (!workspace) throw new Error("insert workspace returned no rows");
    return ctx.repos.workspaceBilling
      .ensureFreeForWorkspace({
        workspaceId: workspace.id,
      })
      .then((row) =>
        ctx.repos.workspaceBilling.syncStripeSubscription({
          workspaceId: row.workspaceId,
          stripeCustomerId: "cus_repo",
          stripeSubscriptionId: "sub_repo",
          planKey: "pro",
          billingInterval: "monthly",
          subscriptionStatus: "active",
          currentPeriodEnd: new Date("2026-06-21T10:00:00.000Z"),
          cancelAtPeriodEnd: false,
        }),
      );
  };
});
