import type {
  BillingStripeClient,
  BillingStripeRequestOptions,
  CreateBillingStripeCheckoutSessionInput,
  CreateBillingStripeCustomerInput,
  CreateBillingStripePortalSessionInput,
  CreateStripeSubscriptionScheduleInput,
  SetStripeSubscriptionCancelAtPeriodEndInput,
  UpdateStripeSubscriptionPriceInput,
  UpdateStripeSubscriptionScheduleInput,
} from "@runsheet/billing/stripe-client";
import { STRIPE_API_VERSION } from "@runsheet/billing/stripe-client";
import type { EmailOutbox } from "@runsheet/database";
import {
  activityLog,
  billingActionOutbox,
  workspaceBilling,
} from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { decryptOutboxBody } from "@runsheet/email/outbox/body-encryption";
import { logger } from "@runsheet/observability";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { truncateAll } from "@test/helpers/db";
import {
  createGraphQLWorkspace,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { sql } from "drizzle-orm";
import Stripe from "stripe";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { env } from "@/app/config";

const WEBHOOK_SECRET = "whsec_test-secret";

describeWithTestApp(
  "Stripe billing webhook",
  (getTestApp) => {
    let testApp: TestApp;
    let infoSpy: ReturnType<typeof vi.spyOn>;
    let errorSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(async () => {
      testApp = getTestApp();
      stripeClient.reset();
      infoSpy = vi.spyOn(logger, "info").mockImplementation(() => logger);
      vi.spyOn(logger, "warn").mockImplementation(() => logger);
      errorSpy = vi.spyOn(logger, "error").mockImplementation(() => logger);
      await truncateAll(testApp.getDb());
      await seedSystemData(testApp.getDb());
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it("verifies the raw signed body and syncs Checkout completion to local billing state", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(
        testApp.app,
        owner.auth,
        "Webhook Checkout",
      );
      stripeClient.subscriptions.set(
        "sub_checkout",
        buildSubscription({
          id: "sub_checkout",
          customerId: "cus_checkout",
          priceId: env.stripe.priceIds.pro.yearly ?? "price_test_pro_yearly",
          status: "active",
        }),
      );

      const event = buildEvent("evt_checkout", "checkout.session.completed", {
        object: "checkout.session",
        id: "cs_checkout",
        customer: "cus_checkout",
        subscription: "sub_checkout",
        metadata: {
          workspaceId,
          planKey: "pro",
          interval: "yearly",
        },
      });
      const response = await postSignedWebhook(testApp, event, {
        origin: "https://not-dashboard.example",
        prettyJson: true,
      });

      expect(response.statusCode).toBe(200);
      const billing =
        await testApp.repos.workspaceBilling.findByWorkspaceId(workspaceId);
      expect(billing).toMatchObject({
        stripeCustomerId: "cus_checkout",
        stripeSubscriptionId: "sub_checkout",
        planKey: "pro",
        billingInterval: "yearly",
        subscriptionStatus: "active",
        cancelAtPeriodEnd: false,
      });
      expect(billing?.currentPeriodEnd?.toISOString()).toBe(
        "2026-06-19T12:00:00.000Z",
      );

      const activities = await testApp
        .getDb()
        .select()
        .from(activityLog)
        .where(sql`${activityLog.type} LIKE 'billing.%'`);
      expect(activities).toHaveLength(1);
      expect(activities[0]).toMatchObject({
        workspaceId,
        type: "billing.subscription_started",
        metadata: { plan_key: "pro", interval: "yearly" },
      });
      expect(JSON.stringify(activities[0]?.metadata)).not.toContain("sub_");
      expect(JSON.stringify(activities[0]?.metadata)).not.toContain("cus_");

      const webhookRow =
        await testApp.repos.stripeEvents.findByStripeEventId("evt_checkout");
      expect(webhookRow?.processingStatus).toBe("processed");
      expect(webhookRow?.processedAt).toBeInstanceOf(Date);

      const [email] = await listBillingEmailRows(testApp);
      expect(email?.templateKey).toBe("system.billing.subscription_started.v1");
      await expectBillingEmailTargetsOwner(testApp, email, owner.id);
      await expectBillingEmailIsSafe(email);

      expect(infoSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          event: "billing.webhook_received",
          event_type: "checkout.session.completed",
          msg: "billing.webhook_received",
        }),
      );
      expect(infoSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          event: "billing.webhook_handler_completed",
          event_type: "checkout.session.completed",
          workspace_id: workspaceId,
          plan_key: "pro",
          billing_interval: "yearly",
          msg: "billing.webhook_handler_completed",
        }),
      );
    });

    it("recomputes and clears over_limit on a checkout-completed upgrade", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(
        testApp.app,
        owner.auth,
        "Checkout Upgrade Clears Over Limit",
      );
      // Simulate a Free workspace flagged over-limit before it upgrades.
      await testApp.repos.workspaceBilling.setOverLimit({
        workspaceId,
        overLimit: true,
      });
      stripeClient.subscriptions.set(
        "sub_checkout_upgrade",
        buildSubscription({
          id: "sub_checkout_upgrade",
          customerId: "cus_checkout_upgrade",
          priceId: env.stripe.priceIds.pro.yearly ?? "price_test_pro_yearly",
          status: "active",
        }),
      );
      const event = buildEvent(
        "evt_checkout_upgrade",
        "checkout.session.completed",
        {
          object: "checkout.session",
          id: "cs_checkout_upgrade",
          customer: "cus_checkout_upgrade",
          subscription: "sub_checkout_upgrade",
          metadata: { workspaceId, planKey: "pro", interval: "yearly" },
        },
      );

      expect((await postSignedWebhook(testApp, event)).statusCode).toBe(200);

      const billing =
        await testApp.repos.workspaceBilling.findByWorkspaceId(workspaceId);
      expect(billing?.planKey).toBe("pro");
      expect(billing?.overLimit).toBe(false);
    });

    it("recomputes and clears over_limit on a subscription.created upgrade", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(
        testApp.app,
        owner.auth,
        "Created Upgrade Clears Over Limit",
      );
      await testApp.repos.workspaceBilling.setStripeCustomerId({
        workspaceId,
        stripeCustomerId: "cus_created_upgrade",
      });
      await testApp.repos.workspaceBilling.setOverLimit({
        workspaceId,
        overLimit: true,
      });
      const event = buildEvent(
        "evt_created_upgrade",
        "customer.subscription.created",
        buildSubscription({
          id: "sub_created_upgrade",
          customerId: "cus_created_upgrade",
          priceId: env.stripe.priceIds.pro.monthly ?? "price_test_pro_monthly",
          status: "active",
        }),
      );

      expect((await postSignedWebhook(testApp, event)).statusCode).toBe(200);

      const billing =
        await testApp.repos.workspaceBilling.findByWorkspaceId(workspaceId);
      expect(billing?.planKey).toBe("pro");
      expect(billing?.overLimit).toBe(false);
    });

    it("rejects missing or invalid signatures without creating trusted webhook rows", async () => {
      const event = buildEvent("evt_bad_signature", "customer.updated", {
        object: "customer",
        id: "cus_bad",
      });
      const payload = JSON.stringify(event);

      const missing = await testApp.app.inject({
        method: "POST",
        url: "/webhooks/stripe",
        headers: { "content-type": "application/json" },
        payload,
      });
      expect(missing.statusCode).toBe(400);

      const invalid = await testApp.app.inject({
        method: "POST",
        url: "/webhooks/stripe",
        headers: {
          "content-type": "application/json",
          "stripe-signature": "invalid",
        },
        payload,
      });
      expect(invalid.statusCode).toBe(400);

      expect(
        await testApp.repos.stripeEvents.findByStripeEventId(
          "evt_bad_signature",
        ),
      ).toBeNull();
    });

    it("returns 200 for duplicate processed events without repeating side effects", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(
        testApp.app,
        owner.auth,
        "Duplicate Processed",
      );
      stripeClient.subscriptions.set(
        "sub_duplicate",
        buildSubscription({
          id: "sub_duplicate",
          customerId: "cus_duplicate",
          priceId:
            env.stripe.priceIds.scale.monthly ?? "price_test_scale_monthly",
          status: "active",
        }),
      );
      const event = buildEvent("evt_duplicate", "checkout.session.completed", {
        object: "checkout.session",
        id: "cs_duplicate",
        customer: "cus_duplicate",
        subscription: "sub_duplicate",
        metadata: {
          workspaceId,
          planKey: "scale",
          interval: "monthly",
        },
      });

      expect((await postSignedWebhook(testApp, event)).statusCode).toBe(200);
      expect((await postSignedWebhook(testApp, event)).statusCode).toBe(200);

      const activities = await testApp
        .getDb()
        .select()
        .from(activityLog)
        .where(sql`${activityLog.type} LIKE 'billing.%'`);
      expect(activities).toHaveLength(1);
      expect(await listBillingEmailRows(testApp)).toHaveLength(1);
    });

    it("marks handler failures as failed with redacted errors and retries failed events", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(
        testApp.app,
        owner.auth,
        "Failed Retry",
      );
      stripeClient.retrieveFailures.set(
        "sub_retry",
        new Error("temporary failure for sub_retry at https://stripe.test"),
      );
      stripeClient.subscriptions.set(
        "sub_retry",
        buildSubscription({
          id: "sub_retry",
          customerId: "cus_retry",
          priceId: env.stripe.priceIds.pro.monthly ?? "price_test_pro_monthly",
          status: "active",
        }),
      );
      const event = buildEvent("evt_retry", "checkout.session.completed", {
        object: "checkout.session",
        id: "cs_retry",
        customer: "cus_retry",
        subscription: "sub_retry",
        metadata: {
          workspaceId,
          planKey: "pro",
          interval: "monthly",
        },
      });

      expect((await postSignedWebhook(testApp, event)).statusCode).toBe(500);
      const failedRow =
        await testApp.repos.stripeEvents.findByStripeEventId("evt_retry");
      expect(failedRow?.processingStatus).toBe("failed");
      expect(failedRow?.errorMessageRedacted).not.toContain("sub_retry");
      expect(failedRow?.errorMessageRedacted).not.toContain("https://");
      expect(errorSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          event: "billing.webhook_failed",
          event_type: "checkout.session.completed",
          failure_stage: "checkout.resolve_subscription",
          msg: "billing.webhook_failed",
        }),
      );
      expect(
        JSON.stringify(
          errorSpy.mock.calls.map((call: [unknown, ...unknown[]]) => call[0]),
        ),
      ).not.toContain("sub_retry");

      expect((await postSignedWebhook(testApp, event)).statusCode).toBe(200);
      const processedRow =
        await testApp.repos.stripeEvents.findByStripeEventId("evt_retry");
      expect(processedRow?.processingStatus).toBe("processed");
    });

    it("returns retryable 5xx for duplicate pending events when another handler owns the lock", async () => {
      await testApp.repos.stripeEvents.createPending({
        stripeEventId: "evt_pending",
        eventType: "customer.updated",
      });
      const event = buildEvent("evt_pending", "customer.updated", {
        object: "customer",
        id: "cus_pending",
      });

      await testApp.getDb().transaction(async (tx) => {
        await tx.execute(
          sql`SELECT pg_advisory_xact_lock(hashtextextended(${"evt_pending"}, 0))`,
        );
        const response = await postSignedWebhook(testApp, event);
        expect(response.statusCode).toBe(500);
      });
    });

    it("syncs subscription created, updated, deleted, and payment failure events without payment activity rows", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(
        testApp.app,
        owner.auth,
        "Subscription Events",
      );
      await testApp.repos.workspaceBilling.setStripeCustomerId({
        workspaceId,
        stripeCustomerId: "cus_sub_events",
      });

      const created = buildEvent(
        "evt_sub_created",
        "customer.subscription.created",
        buildSubscription({
          id: "sub_events",
          customerId: "cus_sub_events",
          priceId: env.stripe.priceIds.pro.monthly ?? "price_test_pro_monthly",
          status: "active",
        }),
      );
      expect((await postSignedWebhook(testApp, created)).statusCode).toBe(200);
      await testApp.repos.emailPreferences.upsertOne({
        userId: owner.id,
        emailType: "system.billing.payment_succeeded",
        enabled: false,
      });

      const updated = buildEvent(
        "evt_sub_updated",
        "customer.subscription.updated",
        buildSubscription({
          id: "sub_events",
          customerId: "cus_sub_events",
          priceId:
            env.stripe.priceIds.scale.yearly ?? "price_test_scale_yearly",
          status: "past_due",
          cancelAtPeriodEnd: true,
        }),
      );
      expect((await postSignedWebhook(testApp, updated)).statusCode).toBe(200);
      let billing =
        await testApp.repos.workspaceBilling.findByWorkspaceId(workspaceId);
      expect(billing).toMatchObject({
        planKey: "scale",
        billingInterval: "yearly",
        subscriptionStatus: "past_due",
        cancelAtPeriodEnd: true,
      });

      const paymentSucceeded = buildEvent(
        "evt_invoice_succeeded",
        "invoice.payment_succeeded",
        buildInvoice("in_succeeded", "cus_sub_events", "sub_events", {
          amountPaid: 5900,
          currency: "usd",
        }),
      );
      expect(
        (await postSignedWebhook(testApp, paymentSucceeded)).statusCode,
      ).toBe(200);
      billing =
        await testApp.repos.workspaceBilling.findByWorkspaceId(workspaceId);
      expect(billing?.subscriptionStatus).toBe("active");
      expect(
        (await listBillingEmailRows(testApp)).map((row) => row.templateKey),
      ).not.toContain("system.billing.payment_succeeded.v1");

      await testApp.repos.emailPreferences.upsertOne({
        userId: owner.id,
        emailType: "system.billing.payment_failed",
        enabled: false,
      });

      const paymentFailed = buildEvent(
        "evt_invoice_failed",
        "invoice.payment_failed",
        buildInvoice("in_failed", "cus_sub_events", "sub_events", {
          amountPaid: 0,
          amountDue: 5900,
          currency: "usd",
        }),
      );
      expect((await postSignedWebhook(testApp, paymentFailed)).statusCode).toBe(
        200,
      );
      billing =
        await testApp.repos.workspaceBilling.findByWorkspaceId(workspaceId);
      expect(billing?.subscriptionStatus).toBe("past_due");
      const paymentFailedEmail = (await listBillingEmailRows(testApp)).find(
        (row) => row.templateKey === "system.billing.payment_failed.v1",
      );
      expect(paymentFailedEmail).toBeDefined();
      await expectBillingEmailTargetsOwner(
        testApp,
        paymentFailedEmail,
        owner.id,
      );
      await expectBillingEmailIsSafe(paymentFailedEmail);
      const workspace = await testApp.repos.workspaces.findById(workspaceId);
      const failedBody = renderPersistedEmailBody(paymentFailedEmail);
      expect(failedBody).toContain(`/${workspace?.slug}/settings/billing`);
      expect(failedBody).not.toContain("billing.stripe");
      expect(failedBody).not.toContain("checkout.stripe");

      const deleted = buildEvent(
        "evt_sub_deleted",
        "customer.subscription.deleted",
        buildSubscription({
          id: "sub_events",
          customerId: "cus_sub_events",
          priceId:
            env.stripe.priceIds.scale.yearly ?? "price_test_scale_yearly",
          status: "canceled",
        }),
      );
      expect((await postSignedWebhook(testApp, deleted)).statusCode).toBe(200);
      billing =
        await testApp.repos.workspaceBilling.findByWorkspaceId(workspaceId);
      expect(billing).toMatchObject({
        planKey: "free",
        billingInterval: null,
        stripeSubscriptionId: null,
        subscriptionStatus: "free",
        cancelAtPeriodEnd: false,
      });

      const activities = await testApp
        .getDb()
        .select()
        .from(activityLog)
        .where(sql`${activityLog.type} LIKE 'billing.%'`)
        .orderBy(activityLog.createdAt);
      expect(activities.map((activity) => activity.type)).toEqual([
        "billing.subscription_started",
        "billing.plan_changed",
        "billing.subscription_canceled",
      ]);
      expect(
        activities.some((activity) => activity.type.includes("payment")),
      ).toBe(false);

      const billingEmails = await listBillingEmailRows(testApp);
      expect(billingEmails.map((row) => row.templateKey).sort()).toEqual(
        [
          "system.billing.payment_failed.v1",
          "system.billing.subscription_canceled.v1",
          "system.billing.subscription_started.v1",
        ].sort(),
      );
      for (const row of billingEmails) {
        await expectBillingEmailTargetsOwner(testApp, row, owner.id);
        await expectBillingEmailIsSafe(row);
      }
    });

    it("ignores a stale out-of-order subscription event and keeps newer state", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(
        testApp.app,
        owner.auth,
        "Out Of Order",
      );
      await testApp.repos.workspaceBilling.setStripeCustomerId({
        workspaceId,
        stripeCustomerId: "cus_ooo",
      });

      const nowSeconds = Math.floor(Date.parse("2026-06-18T12:00:00Z") / 1000);
      // Event B (newer) lands first and sets scale/yearly/active.
      const newer = {
        ...buildEvent(
          "evt_ooo_b",
          "customer.subscription.updated",
          buildSubscription({
            id: "sub_ooo",
            customerId: "cus_ooo",
            priceId:
              env.stripe.priceIds.scale.yearly ?? "price_test_scale_yearly",
            status: "active",
          }),
        ),
        created: nowSeconds,
      };
      expect((await postSignedWebhook(testApp, newer)).statusCode).toBe(200);

      // Event A (older) arrives late carrying stale pro/monthly/past_due state.
      const older = {
        ...buildEvent(
          "evt_ooo_a",
          "customer.subscription.updated",
          buildSubscription({
            id: "sub_ooo",
            customerId: "cus_ooo",
            priceId:
              env.stripe.priceIds.pro.monthly ?? "price_test_pro_monthly",
            status: "past_due",
          }),
        ),
        created: nowSeconds - 600,
      };
      expect((await postSignedWebhook(testApp, older)).statusCode).toBe(200);

      const billing =
        await testApp.repos.workspaceBilling.findByWorkspaceId(workspaceId);
      expect(billing).toMatchObject({
        planKey: "scale",
        billingInterval: "yearly",
        subscriptionStatus: "active",
      });
    });

    it("does not clear pending fields until a scheduled target actually applies", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(
        testApp.app,
        owner.auth,
        "Pending Schedule",
      );
      await testApp.repos.workspaceBilling.syncStripeSubscription({
        workspaceId,
        stripeCustomerId: "cus_pending_schedule",
        stripeSubscriptionId: "sub_pending_schedule",
        planKey: "scale",
        billingInterval: "yearly",
        subscriptionStatus: "active",
        currentPeriodEnd: new Date("2026-06-19T12:00:00.000Z"),
        cancelAtPeriodEnd: false,
      });
      await testApp
        .getDb()
        .update(workspaceBilling)
        .set({
          pendingPlanKey: "pro",
          pendingInterval: "monthly",
          pendingEffectiveAt: new Date("2026-06-19T12:00:00.000Z"),
          stripeSubscriptionScheduleId: "sub_sched_pending",
        })
        .where(sql`${workspaceBilling.workspaceId} = ${workspaceId}`);

      const stillScale = buildEvent(
        "evt_pending_still_scale",
        "customer.subscription.updated",
        buildSubscription({
          id: "sub_pending_schedule",
          customerId: "cus_pending_schedule",
          priceId:
            env.stripe.priceIds.scale.yearly ?? "price_test_scale_yearly",
          status: "active",
        }),
      );
      expect((await postSignedWebhook(testApp, stillScale)).statusCode).toBe(
        200,
      );
      let billing =
        await testApp.repos.workspaceBilling.findByWorkspaceId(workspaceId);
      expect(billing?.pendingPlanKey).toBe("pro");
      expect(billing?.stripeSubscriptionScheduleId).toBe("sub_sched_pending");

      const applied = buildEvent(
        "evt_pending_applied",
        "customer.subscription.updated",
        buildSubscription({
          id: "sub_pending_schedule",
          customerId: "cus_pending_schedule",
          priceId: env.stripe.priceIds.pro.monthly ?? "price_test_pro_monthly",
          status: "active",
        }),
      );
      expect((await postSignedWebhook(testApp, applied)).statusCode).toBe(200);
      billing =
        await testApp.repos.workspaceBilling.findByWorkspaceId(workspaceId);
      expect(billing?.pendingPlanKey).toBeNull();
      expect(billing?.pendingInterval).toBeNull();
      expect(billing?.pendingEffectiveAt).toBeNull();
      expect(billing?.stripeSubscriptionScheduleId).toBeNull();
    });

    it("persists only safe billing summary fields from webhooks", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(
        testApp.app,
        owner.auth,
        "Summary Webhooks",
      );
      await testApp.repos.workspaceBilling.syncStripeSubscription({
        workspaceId,
        stripeCustomerId: "cus_summary_webhooks",
        stripeSubscriptionId: "sub_summary_webhooks",
        planKey: "pro",
        billingInterval: "monthly",
        subscriptionStatus: "active",
        currentPeriodEnd: new Date("2026-06-19T12:00:00.000Z"),
        cancelAtPeriodEnd: false,
      });

      const charge = buildEvent(
        "evt_charge_summary",
        "charge.succeeded",
        buildCharge("ch_summary", "cus_summary_webhooks", {
          brand: "visa",
          last4: "4242",
          expMonth: 7,
          expYear: 2029,
          email: "billing@example.com",
        }),
      );
      expect((await postSignedWebhook(testApp, charge)).statusCode).toBe(200);
      let billing =
        await testApp.repos.workspaceBilling.findByWorkspaceId(workspaceId);
      expect(billing).toMatchObject({
        billingEmail: "billing@example.com",
        paymentMethodBrand: "visa",
        paymentMethodLast4: "4242",
        paymentMethodExpMonth: 7,
        paymentMethodExpYear: 2029,
      });
      expect(JSON.stringify(billing)).not.toContain("pm_");
      expect(JSON.stringify(billing)).not.toContain("card_");

      const chargeWithoutCard = buildEvent(
        "evt_charge_no_card",
        "charge.succeeded",
        {
          object: "charge",
          id: "ch_no_card",
          customer: "cus_summary_webhooks",
        },
      );
      expect(
        (await postSignedWebhook(testApp, chargeWithoutCard)).statusCode,
      ).toBe(200);
      billing =
        await testApp.repos.workspaceBilling.findByWorkspaceId(workspaceId);
      expect(billing?.paymentMethodBrand).toBe("visa");
      expect(billing?.paymentMethodLast4).toBe("4242");

      const paymentFailed = buildEvent(
        "evt_invoice_failed_summary",
        "invoice.payment_failed",
        buildInvoice(
          "in_failed_summary",
          "cus_summary_webhooks",
          "sub_summary_webhooks",
          {
            amountDue: 5900,
            nextPaymentAttempt: 1_779_000_000,
          },
        ),
      );
      expect((await postSignedWebhook(testApp, paymentFailed)).statusCode).toBe(
        200,
      );
      billing =
        await testApp.repos.workspaceBilling.findByWorkspaceId(workspaceId);
      expect(billing?.nextPaymentAttemptAt).toEqual(
        new Date("2026-05-17T06:40:00.000Z"),
      );

      const invoiceUpdated = buildEvent(
        "evt_invoice_updated_summary",
        "invoice.updated",
        buildInvoice(
          "in_updated_summary",
          "cus_summary_webhooks",
          "sub_summary_webhooks",
          {
            status: "paid",
          },
        ),
      );
      expect(
        (await postSignedWebhook(testApp, invoiceUpdated)).statusCode,
      ).toBe(200);
      billing =
        await testApp.repos.workspaceBilling.findByWorkspaceId(workspaceId);
      expect(billing?.nextPaymentAttemptAt).toBeNull();

      const paymentMethodAttached = buildEvent(
        "evt_pm_attached_summary",
        "payment_method.attached",
        buildPaymentMethod("pm_summary", "cus_summary_webhooks"),
      );
      expect(
        (await postSignedWebhook(testApp, paymentMethodAttached)).statusCode,
      ).toBe(200);
      const outboxRows = await testApp
        .getDb()
        .select()
        .from(billingActionOutbox)
        .where(sql`${billingActionOutbox.workspaceId} = ${workspaceId}`);
      expect(
        outboxRows.some((row) => row.actionType === "sync_billing_summary"),
      ).toBe(true);
    });

    it("marks unsupported signed event types processed without business side effects", async () => {
      const response = await postSignedWebhook(
        testApp,
        buildEvent("evt_unsupported", "customer.created", {
          object: "customer",
          id: "cus_unsupported",
        }),
      );
      expect(response.statusCode).toBe(200);
      const row =
        await testApp.repos.stripeEvents.findByStripeEventId("evt_unsupported");
      expect(row?.processingStatus).toBe("processed");
      const activities = await testApp
        .getDb()
        .select()
        .from(activityLog)
        .where(sql`${activityLog.type} LIKE 'billing.%'`);
      expect(activities).toHaveLength(0);
    });
  },
  {
    createBillingStripe: () => {
      stripeClient = new FakeBillingStripeClient();
      return stripeClient;
    },
  },
);

let stripeClient: FakeBillingStripeClient;

class FakeBillingStripeClient implements BillingStripeClient {
  public subscriptions = new Map<string, Stripe.Subscription>();
  public customers = new Map<string, Stripe.Customer>();
  public retrieveFailures = new Map<string, Error>();

  private verifier = new Stripe("sk_test_webhook", {
    apiVersion: STRIPE_API_VERSION,
  });

  reset(): void {
    this.subscriptions.clear();
    this.customers.clear();
    this.retrieveFailures.clear();
  }

  constructWebhookEvent(rawBody: Buffer, signature: string): Stripe.Event {
    return this.verifier.webhooks.constructEvent(
      rawBody,
      signature,
      WEBHOOK_SECRET,
    );
  }

  async retrieveSubscription(
    subscriptionId: string,
  ): Promise<Stripe.Subscription> {
    const failure = this.retrieveFailures.get(subscriptionId);
    if (failure) {
      this.retrieveFailures.delete(subscriptionId);
      throw failure;
    }
    const subscription = this.subscriptions.get(subscriptionId);
    if (!subscription)
      throw new Error(`missing subscription ${subscriptionId}`);
    return subscription;
  }

  async retrieveCustomer(customerId: string): Promise<Stripe.Customer> {
    const customer = this.customers.get(customerId);
    if (!customer) throw new Error(`missing customer ${customerId}`);
    return customer;
  }

  updateSubscriptionPrice(
    _input: UpdateStripeSubscriptionPriceInput,
    _options?: BillingStripeRequestOptions,
  ): Promise<Stripe.Subscription> {
    throw new Error("updateSubscriptionPrice is not used by these tests");
  }

  setSubscriptionCancelAtPeriodEnd(
    _input: SetStripeSubscriptionCancelAtPeriodEndInput,
    _options?: BillingStripeRequestOptions,
  ): Promise<Stripe.Subscription> {
    throw new Error(
      "setSubscriptionCancelAtPeriodEnd is not used by these tests",
    );
  }

  createSubscriptionScheduleFromSubscription(
    _input: CreateStripeSubscriptionScheduleInput,
    _options?: BillingStripeRequestOptions,
  ): Promise<{ id: string }> {
    throw new Error(
      "createSubscriptionScheduleFromSubscription is not used by these tests",
    );
  }

  updateSubscriptionSchedule(
    _input: UpdateStripeSubscriptionScheduleInput,
    _options?: BillingStripeRequestOptions,
  ): Promise<{ id: string }> {
    throw new Error("updateSubscriptionSchedule is not used by these tests");
  }

  async createCustomer(
    _input: CreateBillingStripeCustomerInput,
    _options?: BillingStripeRequestOptions,
  ): Promise<{ id: string }> {
    throw new Error("createCustomer is not used by these tests");
  }

  async createCheckoutSession(
    _input: CreateBillingStripeCheckoutSessionInput,
    _options?: BillingStripeRequestOptions,
  ): Promise<{ url: string }> {
    throw new Error("createCheckoutSession is not used by these tests");
  }

  async createPortalSession(
    _input: CreateBillingStripePortalSessionInput,
    _options?: BillingStripeRequestOptions,
  ): Promise<{ url: string }> {
    throw new Error("createPortalSession is not used by these tests");
  }

  async listInvoices(): Promise<[]> {
    throw new Error("listInvoices is not used by these tests");
  }
}

const postSignedWebhook = (
  testApp: TestApp,
  event: Stripe.Event,
  options: { origin?: string; prettyJson?: boolean } = {},
) => {
  const payload = options.prettyJson
    ? JSON.stringify(event, null, 2)
    : JSON.stringify(event);
  return testApp.app.inject({
    method: "POST",
    url: "/webhooks/stripe",
    headers: {
      "content-type": "application/json",
      "stripe-signature": Stripe.webhooks.generateTestHeaderString({
        payload,
        secret: WEBHOOK_SECRET,
      }),
      ...(options.origin ? { origin: options.origin } : {}),
    },
    payload,
  });
};

const buildEvent = (
  id: string,
  type: Stripe.Event.Type | string,
  object: unknown,
): Stripe.Event =>
  ({
    id,
    object: "event",
    api_version: STRIPE_API_VERSION,
    created: Math.floor(Date.now() / 1000),
    data: { object },
    livemode: false,
    pending_webhooks: 1,
    request: null,
    type,
  }) as unknown as Stripe.Event;

const buildSubscription = (input: {
  id: string;
  customerId: string;
  priceId: string;
  status: Stripe.Subscription.Status;
  cancelAtPeriodEnd?: boolean;
}): Stripe.Subscription =>
  ({
    id: input.id,
    object: "subscription",
    customer: input.customerId,
    status: input.status,
    cancel_at_period_end: input.cancelAtPeriodEnd ?? false,
    items: {
      object: "list",
      data: [
        {
          id: `si_${input.id}`,
          object: "subscription_item",
          current_period_start: Date.parse("2026-05-19T12:00:00.000Z") / 1000,
          current_period_end: Date.parse("2026-06-19T12:00:00.000Z") / 1000,
          price: { id: input.priceId, object: "price" },
        },
      ],
      has_more: false,
      url: "/v1/subscription_items",
    },
  }) as Stripe.Subscription;

const buildInvoice = (
  id: string,
  customerId: string,
  subscriptionId: string,
  options: {
    amountDue?: number;
    amountPaid?: number;
    currency?: string;
    nextPaymentAttempt?: number | null;
    status?: Stripe.Invoice.Status;
  } = {},
): Stripe.Invoice =>
  ({
    id,
    object: "invoice",
    customer: customerId,
    status: options.status ?? null,
    amount_due: options.amountDue ?? null,
    amount_paid: options.amountPaid ?? null,
    currency: options.currency ?? "usd",
    next_payment_attempt: options.nextPaymentAttempt ?? null,
    parent: {
      subscription_details: {
        subscription: subscriptionId,
      },
    },
  }) as Stripe.Invoice;

const buildCharge = (
  id: string,
  customerId: string,
  input: {
    brand: string;
    last4: string;
    expMonth: number;
    expYear: number;
    email?: string | null;
  },
): Stripe.Charge =>
  ({
    id,
    object: "charge",
    customer: customerId,
    payment_method: "pm_do_not_store",
    payment_intent: "pi_do_not_store",
    receipt_url: "https://receipt.stripe.test/do-not-store",
    billing_details: {
      email: input.email ?? null,
      address: {
        country: "NL",
      },
    },
    payment_method_details: {
      type: "card",
      card: {
        brand: input.brand,
        last4: input.last4,
        exp_month: input.expMonth,
        exp_year: input.expYear,
        fingerprint: "fingerprint_do_not_store",
        checks: { address_line1_check: "pass" },
        funding: "credit",
      },
    },
  }) as unknown as Stripe.Charge;

const buildPaymentMethod = (
  id: string,
  customerId: string,
): Stripe.PaymentMethod =>
  ({
    id,
    object: "payment_method",
    customer: customerId,
    type: "card",
    card: {
      brand: "visa",
      last4: "4242",
    },
  }) as Stripe.PaymentMethod;

const listBillingEmailRows = async (testApp: TestApp): Promise<EmailOutbox[]> =>
  (await testApp.repos.emailOutbox.listAll()).filter((row) =>
    row.templateKey.startsWith("system.billing."),
  );

const expectBillingEmailTargetsOwner = async (
  testApp: TestApp,
  row: EmailOutbox | undefined,
  ownerId: string,
): Promise<void> => {
  const owner = await testApp.repos.users.findById(ownerId);
  expect(row?.recipientEmail).toBe(owner?.email);
};

const expectBillingEmailIsSafe = async (
  row: EmailOutbox | undefined,
): Promise<void> => {
  expect(row).toBeDefined();
  if (!row) return;
  const persisted = JSON.stringify({
    dedupeKey: row.dedupeKey,
    metadata: row.metadata,
    subject: row.subject,
  });
  const rendered = renderPersistedEmailBody(row);
  for (const value of [persisted, rendered]) {
    expect(value).not.toMatch(/\b(?:cs|cus|evt|in|sub)_[A-Za-z0-9_]+/);
    expect(value).not.toContain("billing.stripe");
    expect(value).not.toContain("checkout.stripe");
    expect(value).not.toContain("invoice.stripe");
    // Guard against leaking Stripe payment-method object ids (card_…/pm_…).
    // A bare "card" match is too broad: the shared email layout uses
    // card-styled containers (e.g. the "eml-card" CSS class).
    expect(value).not.toContain("card_");
    expect(value).not.toContain("pm_");
  }
};

const renderPersistedEmailBody = (row: EmailOutbox | undefined): string => {
  if (!row) return "";
  return [
    row.subject ?? "",
    decryptOutboxBody(row.html ?? "", env.email.outboxBodyEncryptionKey),
    decryptOutboxBody(row.text ?? "", env.email.outboxBodyEncryptionKey),
  ].join("\n");
};
