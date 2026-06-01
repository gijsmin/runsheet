import { describe, expect, it, vi } from "vitest";

const config = {
  secretKey: "sk_test_unit",
  webhookSecret: "whsec_unit",
  priceIds: {
    pro: {
      monthly: "price_pro_monthly",
      yearly: "price_pro_yearly",
    },
    scale: {
      monthly: "price_scale_monthly",
      yearly: "price_scale_yearly",
    },
  },
};

describe("Billing Stripe SDK wrapper calls", () => {
  it("updates subscription prices with immediate invoicing and intentional billing-cycle reset", async () => {
    const update = vi.fn().mockResolvedValue({ id: "sub_1" });
    vi.doMock("stripe", () => ({
      default: class StripeMock {
        public subscriptions = { update };
      },
    }));
    vi.resetModules();
    try {
      const { createBillingStripeClient } = await import("./stripe-client");
      const client = createBillingStripeClient(config);

      await client.updateSubscriptionPrice({
        subscriptionId: "sub_1",
        subscriptionItemId: "si_1",
        priceId: "price_scale_yearly",
      });

      expect(update).toHaveBeenCalledWith(
        "sub_1",
        {
          items: [{ id: "si_1", price: "price_scale_yearly" }],
          proration_behavior: "always_invoice",
          billing_cycle_anchor: "now",
        },
        undefined,
      );
    } finally {
      vi.doUnmock("stripe");
      vi.resetModules();
    }
  });

  it("updates subscription schedules without immediate proration", async () => {
    const update = vi.fn().mockResolvedValue({ id: "sub_sched_1" });
    vi.doMock("stripe", () => ({
      default: class StripeMock {
        public subscriptionSchedules = { update };
      },
    }));
    vi.resetModules();
    try {
      const { createBillingStripeClient } = await import("./stripe-client");
      const client = createBillingStripeClient(config);

      await client.updateSubscriptionSchedule({
        scheduleId: "sub_sched_1",
        currentPriceId: "price_scale_yearly",
        targetPriceId: "price_pro_monthly",
        currentPeriodStart: new Date("2026-05-19T12:00:00.000Z"),
        currentPeriodEnd: new Date("2026-06-19T12:00:00.000Z"),
        quantity: 1,
      });

      expect(update).toHaveBeenCalledWith(
        "sub_sched_1",
        {
          phases: [
            {
              items: [{ price: "price_scale_yearly", quantity: 1 }],
              start_date: 1_779_192_000,
              end_date: 1_781_870_400,
            },
            {
              items: [{ price: "price_pro_monthly", quantity: 1 }],
              start_date: 1_781_870_400,
            },
          ],
          proration_behavior: "none",
        },
        undefined,
      );
    } finally {
      vi.doUnmock("stripe");
      vi.resetModules();
    }
  });

  it("lists invoices with Stripe pagination and maps only the safe billing fields", async () => {
    const list = vi.fn().mockResolvedValue({
      data: [
        {
          id: "in_1",
          object: "invoice",
          amount_due: 12345,
          currency: "EUR",
          status: "paid",
          created: 1_779_271_200,
          hosted_invoice_url: "https://stripe.example/in_1",
          invoice_pdf: "https://stripe.example/in_1.pdf",
        },
      ],
    });
    vi.doMock("stripe", () => ({
      default: class StripeMock {
        public invoices = { list };
      },
    }));
    vi.resetModules();
    try {
      const { createBillingStripeClient } = await import("./stripe-client");
      const client = createBillingStripeClient(config);

      const invoices = await client.listInvoices({
        customerId: "cus_1",
        limit: 11,
        startingAfter: "in_before",
      });

      expect(list).toHaveBeenCalledWith({
        customer: "cus_1",
        limit: 11,
        starting_after: "in_before",
      });
      expect(invoices).toEqual([
        {
          stripeInvoiceId: "in_1",
          amountDueCents: 12345,
          currency: "eur",
          status: "paid",
          createdAt: new Date("2026-05-20T10:00:00.000Z"),
          hostedInvoiceUrl: "https://stripe.example/in_1",
          invoicePdfUrl: "https://stripe.example/in_1.pdf",
        },
      ]);
    } finally {
      vi.doUnmock("stripe");
      vi.resetModules();
    }
  });

  it("retrieves customer and subscription with requested expansions", async () => {
    const customersRetrieve = vi.fn().mockResolvedValue({
      id: "cus_1",
      object: "customer",
    });
    const subscriptionsRetrieve = vi.fn().mockResolvedValue({
      id: "sub_1",
      object: "subscription",
    });
    vi.doMock("stripe", () => ({
      default: class StripeMock {
        public customers = { retrieve: customersRetrieve };
        public subscriptions = { retrieve: subscriptionsRetrieve };
      },
    }));
    vi.resetModules();
    try {
      const { createBillingStripeClient } = await import("./stripe-client");
      const client = createBillingStripeClient(config);

      await client.retrieveCustomer("cus_1", {
        expand: ["invoice_settings.default_payment_method"],
      });
      await client.retrieveSubscription("sub_1", {
        expand: ["default_payment_method", "latest_invoice"],
      });

      expect(customersRetrieve).toHaveBeenCalledWith("cus_1", {
        expand: ["invoice_settings.default_payment_method"],
      });
      expect(subscriptionsRetrieve).toHaveBeenCalledWith("sub_1", {
        expand: ["default_payment_method", "latest_invoice"],
      });
    } finally {
      vi.doUnmock("stripe");
      vi.resetModules();
    }
  });
});
