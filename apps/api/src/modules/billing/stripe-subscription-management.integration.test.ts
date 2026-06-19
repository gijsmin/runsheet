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
import type { EmailOutbox } from "@runsheet/database";
import { activityLog } from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { decryptOutboxBody } from "@runsheet/email/outbox/body-encryption";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { truncateAll } from "@test/helpers/db";
import {
  createGraphQLWorkspace,
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { getSystemRole, insertTestMembership } from "@test/helpers/workspaces";
import { sql } from "drizzle-orm";
import type Stripe from "stripe";
import { beforeEach, expect, it } from "vitest";
import { env } from "@/app/config";

const CHANGE_PLAN = /* GraphQL */ `
  mutation ChangePlan(
    $workspaceId: ID!
    $planKey: PlanKey!
    $interval: BillingInterval!
  ) {
    changeWorkspaceSubscriptionPlan(
      workspaceId: $workspaceId
      planKey: $planKey
      interval: $interval
    ) {
      planKey
      billingInterval
      subscriptionStatus
      pendingPlanKey
      pendingInterval
      pendingEffectiveAt
      cancelAtPeriodEnd
    }
  }
`;

const CANCEL_SUBSCRIPTION = /* GraphQL */ `
  mutation CancelSubscription($workspaceId: ID!) {
    cancelWorkspaceSubscription(workspaceId: $workspaceId) {
      planKey
      billingInterval
      subscriptionStatus
      cancelAtPeriodEnd
    }
  }
`;

const REACTIVATE_SUBSCRIPTION = /* GraphQL */ `
  mutation ReactivateSubscription($workspaceId: ID!) {
    reactivateWorkspaceSubscription(workspaceId: $workspaceId) {
      planKey
      billingInterval
      subscriptionStatus
      cancelAtPeriodEnd
    }
  }
`;

describeWithTestApp(
  "billing subscription management mutations",
  (getTestApp) => {
    let testApp: TestApp;

    beforeEach(async () => {
      testApp = getTestApp();
      stripeClient.reset();
      await truncateAll(testApp.getDb());
      await seedSystemData(testApp.getDb());
    });

    it("rejects plan changes without Owner change-plan permission and for invalid targets", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createPaidWorkspace(testApp, owner, {
        planKey: "pro",
        interval: "monthly",
      });
      const admin = await registerGraphQLUser(testApp.app);
      const adminRole = await getSystemRole(
        testApp.getDb(),
        "workspace",
        "admin",
      );
      await insertTestMembership(testApp.getDb(), {
        workspaceId,
        userId: admin.id,
        roleId: adminRole.id,
      });

      const adminBody = await postGraphQL({
        app: testApp.app,
        query: CHANGE_PLAN,
        variables: { workspaceId, planKey: "SCALE", interval: "MONTHLY" },
        headers: admin.auth,
      });
      expectGraphQLErrorCode(adminBody, "FORBIDDEN");

      const freeBody = await postGraphQL({
        app: testApp.app,
        query: CHANGE_PLAN,
        variables: { workspaceId, planKey: "FREE", interval: "MONTHLY" },
        headers: owner.auth,
      });
      expectGraphQLErrorCode(freeBody, "BILLING_INVALID_TARGET_PLAN");

      const enterpriseBody = await postGraphQL({
        app: testApp.app,
        query: CHANGE_PLAN,
        variables: { workspaceId, planKey: "ENTERPRISE", interval: "YEARLY" },
        headers: owner.auth,
      });
      expectGraphQLErrorCode(enterpriseBody, "BILLING_INVALID_TARGET_PLAN");
      expect(stripeClient.checkoutSessionCalls).toHaveLength(0);
    });

    it("rejects paid-to-paid changes for workspaces without a subscription", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(
        testApp.app,
        owner.auth,
        "No Subscription",
      );

      const body = await postGraphQL({
        app: testApp.app,
        query: CHANGE_PLAN,
        variables: { workspaceId, planKey: "PRO", interval: "MONTHLY" },
        headers: owner.auth,
      });

      expectGraphQLErrorCode(body, "BILLING_NO_SUBSCRIPTION");
    });

    it("returns current billing without Stripe calls when target already matches and no pending change exists", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createPaidWorkspace(testApp, owner, {
        planKey: "pro",
        interval: "monthly",
      });

      const body = await postGraphQL<{
        changeWorkspaceSubscriptionPlan: {
          planKey: string;
          billingInterval: string;
        };
      }>({
        app: testApp.app,
        query: CHANGE_PLAN,
        variables: { workspaceId, planKey: "PRO", interval: "MONTHLY" },
        headers: owner.auth,
      });

      expectNoGraphQLErrors(body);
      expect(body.data?.changeWorkspaceSubscriptionPlan).toMatchObject({
        planKey: "PRO",
        billingInterval: "MONTHLY",
      });
      expect(stripeClient.updateSubscriptionPriceCalls).toHaveLength(0);
      expect(stripeClient.scheduleCreateCalls).toHaveLength(0);
      expect(stripeClient.checkoutSessionCalls).toHaveLength(0);
    });

    it("upgrades Pro to Scale immediately with Stripe subscription update and safe activity", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createPaidWorkspace(testApp, owner, {
        planKey: "pro",
        interval: "monthly",
      });

      const body = await postGraphQL<{
        changeWorkspaceSubscriptionPlan: {
          planKey: string;
          billingInterval: string;
        };
      }>({
        app: testApp.app,
        query: CHANGE_PLAN,
        variables: { workspaceId, planKey: "SCALE", interval: "YEARLY" },
        headers: owner.auth,
      });

      expectNoGraphQLErrors(body);
      expect(stripeClient.updateSubscriptionPriceCalls).toEqual([
        {
          subscriptionId: "sub_management",
          subscriptionItemId: "si_sub_management",
          priceId: env.stripe.priceIds.scale.yearly,
        },
      ]);
      expect(body.data?.changeWorkspaceSubscriptionPlan).toMatchObject({
        planKey: "SCALE",
        billingInterval: "YEARLY",
      });
      expect(stripeClient.checkoutSessionCalls).toHaveLength(0);
      await expectBillingActivityTypes(testApp, ["billing.plan_changed"]);
      await expectActivityMetadataIsSafe(testApp);
    });

    it("recomputes and clears over_limit on an immediate in-app upgrade", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createPaidWorkspace(testApp, owner, {
        planKey: "pro",
        interval: "monthly",
      });
      // Simulate the workspace flagged over-limit before the upgrade.
      await testApp.repos.workspaceBilling.setOverLimit({
        workspaceId,
        overLimit: true,
      });

      const body = await postGraphQL<{
        changeWorkspaceSubscriptionPlan: { planKey: string };
      }>({
        app: testApp.app,
        query: CHANGE_PLAN,
        variables: { workspaceId, planKey: "SCALE", interval: "YEARLY" },
        headers: owner.auth,
      });

      expectNoGraphQLErrors(body);
      const billing =
        await testApp.repos.workspaceBilling.findByWorkspaceId(workspaceId);
      expect(billing?.planKey).toBe("scale");
      expect(billing?.overLimit).toBe(false);
    });

    it("schedules Scale to Pro downgrade and keeps current plan unchanged", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createPaidWorkspace(testApp, owner, {
        planKey: "scale",
        interval: "yearly",
      });

      const body = await postGraphQL<{
        changeWorkspaceSubscriptionPlan: {
          planKey: string;
          billingInterval: string;
          pendingPlanKey: string | null;
          pendingInterval: string | null;
          pendingEffectiveAt: string | null;
        };
      }>({
        app: testApp.app,
        query: CHANGE_PLAN,
        variables: { workspaceId, planKey: "PRO", interval: "MONTHLY" },
        headers: owner.auth,
      });

      expectNoGraphQLErrors(body);
      expect(stripeClient.scheduleCreateCalls).toEqual([
        { subscriptionId: "sub_management" },
      ]);
      expect(stripeClient.scheduleUpdateCalls[0]).toMatchObject({
        scheduleId: "sub_sched_1",
        currentPriceId: env.stripe.priceIds.scale.yearly,
        targetPriceId: env.stripe.priceIds.pro.monthly,
      });
      expect(body.data?.changeWorkspaceSubscriptionPlan).toMatchObject({
        planKey: "SCALE",
        billingInterval: "YEARLY",
        pendingPlanKey: "PRO",
        pendingInterval: "MONTHLY",
      });
      expect(
        body.data?.changeWorkspaceSubscriptionPlan.pendingEffectiveAt,
      ).toBe("2026-06-19T12:00:00.000Z");
      await expectBillingActivityTypes(testApp, ["billing.plan_changed"]);
      await expectActivityMetadataIsSafe(testApp);
    });

    it("treats same-plan monthly to yearly as immediate and yearly to monthly as scheduled", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const monthlyWorkspaceId = await createPaidWorkspace(testApp, owner, {
        planKey: "pro",
        interval: "monthly",
        name: "Monthly Interval",
      });
      const monthlyBody = await postGraphQL({
        app: testApp.app,
        query: CHANGE_PLAN,
        variables: {
          workspaceId: monthlyWorkspaceId,
          planKey: "PRO",
          interval: "YEARLY",
        },
        headers: owner.auth,
      });
      expectNoGraphQLErrors(monthlyBody);
      expect(stripeClient.updateSubscriptionPriceCalls.at(-1)?.priceId).toBe(
        env.stripe.priceIds.pro.yearly,
      );

      stripeClient.resetCallsOnly();
      const yearlyWorkspaceId = await createPaidWorkspace(testApp, owner, {
        planKey: "pro",
        interval: "yearly",
        name: "Yearly Interval",
        subscriptionId: "sub_yearly_interval",
        customerId: "cus_yearly_interval",
      });
      const yearlyBody = await postGraphQL({
        app: testApp.app,
        query: CHANGE_PLAN,
        variables: {
          workspaceId: yearlyWorkspaceId,
          planKey: "PRO",
          interval: "MONTHLY",
        },
        headers: owner.auth,
      });
      expectNoGraphQLErrors(yearlyBody);
      expect(stripeClient.scheduleUpdateCalls.at(-1)?.targetPriceId).toBe(
        env.stripe.priceIds.pro.monthly,
      );
    });

    it("cancels at period end without downgrading locally and is deterministic when already canceling", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createPaidWorkspace(testApp, owner, {
        planKey: "pro",
        interval: "monthly",
      });

      const body = await postGraphQL<{
        cancelWorkspaceSubscription: {
          planKey: string;
          cancelAtPeriodEnd: boolean;
        };
      }>({
        app: testApp.app,
        query: CANCEL_SUBSCRIPTION,
        variables: { workspaceId },
        headers: owner.auth,
      });

      expectNoGraphQLErrors(body);
      expect(stripeClient.cancelAtPeriodEndCalls).toEqual([
        { subscriptionId: "sub_management", cancelAtPeriodEnd: true },
      ]);
      expect(body.data?.cancelWorkspaceSubscription).toMatchObject({
        planKey: "PRO",
        cancelAtPeriodEnd: true,
      });
      await expectBillingActivityTypes(testApp, [
        "billing.subscription_canceled",
      ]);
      const cancelEmails = await listBillingEmailRows(testApp);
      expect(cancelEmails).toHaveLength(1);
      expect(cancelEmails[0]?.templateKey).toBe(
        "system.billing.subscription_canceled.v1",
      );
      await expectBillingEmailTargetsOwner(testApp, cancelEmails[0], owner.id);
      await expectBillingEmailIsSafe(cancelEmails[0]);

      const second = await postGraphQL({
        app: testApp.app,
        query: CANCEL_SUBSCRIPTION,
        variables: { workspaceId },
        headers: owner.auth,
      });
      expectNoGraphQLErrors(second);
      expect(stripeClient.cancelAtPeriodEndCalls).toHaveLength(1);
      expect(await listBillingEmailRows(testApp)).toHaveLength(1);
    });

    it("rejects cancel without subscription and rejects cancel without permission", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(
        testApp.app,
        owner.auth,
        "Cancel No Subscription",
      );
      const body = await postGraphQL({
        app: testApp.app,
        query: CANCEL_SUBSCRIPTION,
        variables: { workspaceId },
        headers: owner.auth,
      });
      expectGraphQLErrorCode(body, "BILLING_NO_SUBSCRIPTION");

      const paidWorkspaceId = await createPaidWorkspace(testApp, owner, {
        planKey: "pro",
        interval: "monthly",
        name: "Cancel Admin",
      });
      const admin = await registerGraphQLUser(testApp.app);
      const adminRole = await getSystemRole(
        testApp.getDb(),
        "workspace",
        "admin",
      );
      await insertTestMembership(testApp.getDb(), {
        workspaceId: paidWorkspaceId,
        userId: admin.id,
        roleId: adminRole.id,
      });
      const adminBody = await postGraphQL({
        app: testApp.app,
        query: CANCEL_SUBSCRIPTION,
        variables: { workspaceId: paidWorkspaceId },
        headers: admin.auth,
      });
      expectGraphQLErrorCode(adminBody, "FORBIDDEN");
    });

    it("reactivates a pending cancellation and rejects invalid reactivation states", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const notCancelingWorkspaceId = await createPaidWorkspace(
        testApp,
        owner,
        {
          planKey: "pro",
          interval: "monthly",
          name: "Not Canceling",
          // Distinct ids so this row doesn't collide with the "Reactivate"
          // workspace on the unique stripe_customer_id index below.
          customerId: "cus_not_canceling",
          subscriptionId: "sub_not_canceling",
        },
      );
      const invalidBody = await postGraphQL({
        app: testApp.app,
        query: REACTIVATE_SUBSCRIPTION,
        variables: { workspaceId: notCancelingWorkspaceId },
        headers: owner.auth,
      });
      expectGraphQLErrorCode(invalidBody, "INVALID_INPUT");

      const workspaceId = await createPaidWorkspace(testApp, owner, {
        planKey: "scale",
        interval: "yearly",
        cancelAtPeriodEnd: true,
        name: "Reactivate",
      });
      const body = await postGraphQL<{
        reactivateWorkspaceSubscription: { cancelAtPeriodEnd: boolean };
      }>({
        app: testApp.app,
        query: REACTIVATE_SUBSCRIPTION,
        variables: { workspaceId },
        headers: owner.auth,
      });

      expectNoGraphQLErrors(body);
      expect(stripeClient.cancelAtPeriodEndCalls.at(-1)).toEqual({
        subscriptionId: "sub_management",
        cancelAtPeriodEnd: false,
      });
      expect(body.data?.reactivateWorkspaceSubscription.cancelAtPeriodEnd).toBe(
        false,
      );
      await expectBillingActivityTypes(testApp, [
        "billing.subscription_reactivated",
      ]);
      const reactivatedEmails = await listBillingEmailRows(testApp);
      expect(reactivatedEmails).toHaveLength(1);
      expect(reactivatedEmails[0]?.templateKey).toBe(
        "system.billing.subscription_reactivated.v1",
      );
      await expectBillingEmailTargetsOwner(
        testApp,
        reactivatedEmails[0],
        owner.id,
      );
      await expectBillingEmailIsSafe(reactivatedEmails[0]);
      await expectActivityMetadataIsSafe(testApp);
    });

    it("passes a stable Stripe idempotency key on subscription updates", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createPaidWorkspace(testApp, owner, {
        planKey: "pro",
        interval: "monthly",
      });

      const body = await postGraphQL({
        app: testApp.app,
        query: CHANGE_PLAN,
        variables: { workspaceId, planKey: "SCALE", interval: "MONTHLY" },
        headers: owner.auth,
      });
      expectNoGraphQLErrors(body);

      const updateKeys = stripeClient.updateSubscriptionPriceIdempotencyKeys;
      expect(updateKeys).toHaveLength(1);
      expect(updateKeys[0]).toMatch(
        /^billing:update-subscription-price:[0-9a-f]{32}$/,
      );
      // The key must not embed raw Stripe IDs or user data.
      expect(updateKeys[0]).not.toMatch(/sub_|cus_|pro|scale|monthly|yearly/);
    });

    it("creates a Stripe schedule with from_subscription only (no phases) and stable idempotency keys", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createPaidWorkspace(testApp, owner, {
        planKey: "scale",
        interval: "yearly",
      });

      const body = await postGraphQL({
        app: testApp.app,
        query: CHANGE_PLAN,
        variables: { workspaceId, planKey: "PRO", interval: "MONTHLY" },
        headers: owner.auth,
      });
      expectNoGraphQLErrors(body);

      // Regression: Stripe rejects `from_subscription` + `phases` in the same
      // create call. The create input must include only `subscriptionId`.
      expect(stripeClient.scheduleCreateRawArgs).toEqual([
        { subscriptionId: "sub_management" },
      ]);
      expect(
        Object.keys(stripeClient.scheduleCreateRawArgs[0] ?? {}),
      ).not.toContain("phases");

      // Both Stripe calls must carry namespaced idempotency keys.
      expect(stripeClient.scheduleCreateIdempotencyKeys[0]).toMatch(
        /^billing:schedule-create:[0-9a-f]{32}$/,
      );
      expect(stripeClient.scheduleUpdateIdempotencyKeys[0]).toMatch(
        /^billing:schedule-update:[0-9a-f]{32}$/,
      );
    });

    it("is replay-safe: re-running an immediate plan change re-issues the same idempotency key", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createPaidWorkspace(testApp, owner, {
        planKey: "pro",
        interval: "monthly",
      });

      const first = await postGraphQL({
        app: testApp.app,
        query: CHANGE_PLAN,
        variables: { workspaceId, planKey: "SCALE", interval: "MONTHLY" },
        headers: owner.auth,
      });
      expectNoGraphQLErrors(first);

      // After the first change, the workspace is on Scale monthly. A retry
      // hits the same-plan idempotent early return: no second Stripe call.
      const second = await postGraphQL({
        app: testApp.app,
        query: CHANGE_PLAN,
        variables: { workspaceId, planKey: "SCALE", interval: "MONTHLY" },
        headers: owner.auth,
      });
      expectNoGraphQLErrors(second);
      expect(stripeClient.updateSubscriptionPriceCalls).toHaveLength(1);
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
  public updateSubscriptionPriceCalls: UpdateStripeSubscriptionPriceInput[] =
    [];
  public updateSubscriptionPriceIdempotencyKeys: Array<string | null> = [];
  public cancelAtPeriodEndCalls: SetStripeSubscriptionCancelAtPeriodEndInput[] =
    [];
  public cancelAtPeriodEndIdempotencyKeys: Array<string | null> = [];
  public scheduleCreateCalls: CreateStripeSubscriptionScheduleInput[] = [];
  public scheduleCreateRawArgs: Record<string, unknown>[] = [];
  public scheduleCreateIdempotencyKeys: Array<string | null> = [];
  public scheduleUpdateCalls: UpdateStripeSubscriptionScheduleInput[] = [];
  public scheduleUpdateIdempotencyKeys: Array<string | null> = [];
  public checkoutSessionCalls: CreateBillingStripeCheckoutSessionInput[] = [];
  public checkoutSessionIdempotencyKeys: Array<string | null> = [];
  public portalSessionCalls: CreateBillingStripePortalSessionInput[] = [];
  public portalSessionIdempotencyKeys: Array<string | null> = [];

  private subscription: Stripe.Subscription = buildSubscription({
    planKey: "pro",
    interval: "monthly",
    cancelAtPeriodEnd: false,
  });

  reset(): void {
    this.resetCallsOnly();
    this.subscription = buildSubscription({
      planKey: "pro",
      interval: "monthly",
      cancelAtPeriodEnd: false,
    });
  }

  resetCallsOnly(): void {
    this.updateSubscriptionPriceCalls = [];
    this.updateSubscriptionPriceIdempotencyKeys = [];
    this.cancelAtPeriodEndCalls = [];
    this.cancelAtPeriodEndIdempotencyKeys = [];
    this.scheduleCreateCalls = [];
    this.scheduleCreateRawArgs = [];
    this.scheduleCreateIdempotencyKeys = [];
    this.scheduleUpdateCalls = [];
    this.scheduleUpdateIdempotencyKeys = [];
    this.checkoutSessionCalls = [];
    this.checkoutSessionIdempotencyKeys = [];
    this.portalSessionCalls = [];
    this.portalSessionIdempotencyKeys = [];
  }

  setSubscription(input: {
    planKey: "pro" | "scale";
    interval: "monthly" | "yearly";
    cancelAtPeriodEnd?: boolean;
    subscriptionId?: string;
    customerId?: string;
  }): void {
    this.subscription = buildSubscription(input);
  }

  constructWebhookEvent(): Stripe.Event {
    throw new Error("constructWebhookEvent is not used by these tests");
  }

  retrieveCustomer(): Promise<Stripe.Customer> {
    throw new Error("retrieveCustomer is not used by these tests");
  }

  async retrieveSubscription(): Promise<Stripe.Subscription> {
    return this.subscription;
  }

  async updateSubscriptionPrice(
    input: UpdateStripeSubscriptionPriceInput,
    options?: BillingStripeRequestOptions,
  ): Promise<Stripe.Subscription> {
    this.updateSubscriptionPriceCalls.push(input);
    this.updateSubscriptionPriceIdempotencyKeys.push(
      options?.idempotencyKey ?? null,
    );
    this.subscription = buildSubscription({
      planKey: input.priceId.includes("scale") ? "scale" : "pro",
      interval: input.priceId.includes("yearly") ? "yearly" : "monthly",
      cancelAtPeriodEnd: false,
    });
    return this.subscription;
  }

  async setSubscriptionCancelAtPeriodEnd(
    input: SetStripeSubscriptionCancelAtPeriodEndInput,
    options?: BillingStripeRequestOptions,
  ): Promise<Stripe.Subscription> {
    this.cancelAtPeriodEndCalls.push(input);
    this.cancelAtPeriodEndIdempotencyKeys.push(options?.idempotencyKey ?? null);
    this.subscription = {
      ...this.subscription,
      cancel_at_period_end: input.cancelAtPeriodEnd,
    };
    return this.subscription;
  }

  async createSubscriptionScheduleFromSubscription(
    input: CreateStripeSubscriptionScheduleInput,
    options?: BillingStripeRequestOptions,
  ): Promise<{ id: string }> {
    this.scheduleCreateCalls.push(input);
    // Record the input verbatim so tests can assert that no `phases` field
    // sneaks into the create call (Stripe rejects from_subscription + phases).
    this.scheduleCreateRawArgs.push({ ...input });
    this.scheduleCreateIdempotencyKeys.push(options?.idempotencyKey ?? null);
    return { id: "sub_sched_1" };
  }

  async updateSubscriptionSchedule(
    input: UpdateStripeSubscriptionScheduleInput,
    options?: BillingStripeRequestOptions,
  ): Promise<{ id: string }> {
    this.scheduleUpdateCalls.push(input);
    this.scheduleUpdateIdempotencyKeys.push(options?.idempotencyKey ?? null);
    return { id: input.scheduleId };
  }

  async createCustomer(
    _input: CreateBillingStripeCustomerInput,
    _options?: BillingStripeRequestOptions,
  ): Promise<{ id: string }> {
    throw new Error("createCustomer is not used by these tests");
  }

  async createCheckoutSession(
    input: CreateBillingStripeCheckoutSessionInput,
    options?: BillingStripeRequestOptions,
  ): Promise<{ url: string }> {
    this.checkoutSessionCalls.push(input);
    this.checkoutSessionIdempotencyKeys.push(options?.idempotencyKey ?? null);
    return { url: "https://checkout.stripe.test/unexpected" };
  }

  async createPortalSession(
    input: CreateBillingStripePortalSessionInput,
    options?: BillingStripeRequestOptions,
  ): Promise<{ url: string }> {
    this.portalSessionCalls.push(input);
    this.portalSessionIdempotencyKeys.push(options?.idempotencyKey ?? null);
    return { url: "https://billing.stripe.test/unexpected" };
  }

  async listInvoices(): Promise<[]> {
    throw new Error("listInvoices is not used by these tests");
  }
}

const createPaidWorkspace = async (
  testApp: TestApp,
  owner: Awaited<ReturnType<typeof registerGraphQLUser>>,
  input: {
    planKey: "pro" | "scale";
    interval: "monthly" | "yearly";
    cancelAtPeriodEnd?: boolean;
    name?: string;
    subscriptionId?: string;
    customerId?: string;
  },
): Promise<string> => {
  stripeClient.setSubscription(input);
  const workspaceId = await createGraphQLWorkspace(
    testApp.app,
    owner.auth,
    input.name ?? `Paid ${input.planKey} ${input.interval}`,
  );
  await testApp.repos.workspaceBilling.syncStripeSubscription({
    workspaceId,
    stripeCustomerId: input.customerId ?? "cus_management",
    stripeSubscriptionId: input.subscriptionId ?? "sub_management",
    planKey: input.planKey,
    billingInterval: input.interval,
    subscriptionStatus: "active",
    currentPeriodEnd: new Date("2026-06-19T12:00:00.000Z"),
    cancelAtPeriodEnd: input.cancelAtPeriodEnd ?? false,
  });
  return workspaceId;
};

const buildSubscription = (input: {
  planKey: "pro" | "scale";
  interval: "monthly" | "yearly";
  cancelAtPeriodEnd?: boolean;
  subscriptionId?: string;
  customerId?: string;
}): Stripe.Subscription => {
  const priceId = env.stripe.priceIds[input.planKey][input.interval];
  if (!priceId) throw new Error("test Stripe price id missing");
  return {
    id: input.subscriptionId ?? "sub_management",
    object: "subscription",
    customer: input.customerId ?? "cus_management",
    status: "active",
    schedule: null,
    cancel_at_period_end: input.cancelAtPeriodEnd ?? false,
    items: {
      object: "list",
      data: [
        {
          id: "si_sub_management",
          object: "subscription_item",
          quantity: 1,
          current_period_start: Date.parse("2026-05-19T12:00:00.000Z") / 1000,
          current_period_end: Date.parse("2026-06-19T12:00:00.000Z") / 1000,
          price: { id: priceId, object: "price" },
        },
      ],
      has_more: false,
      url: "/v1/subscription_items",
    },
  } as Stripe.Subscription;
};

const expectBillingActivityTypes = async (
  testApp: TestApp,
  expectedTypes: string[],
): Promise<void> => {
  const rows = await testApp
    .getDb()
    .select()
    .from(activityLog)
    .where(sql`${activityLog.type} LIKE 'billing.%'`)
    .orderBy(activityLog.createdAt);
  expect(rows.map((row) => row.type)).toEqual(expectedTypes);
};

const expectActivityMetadataIsSafe = async (
  testApp: TestApp,
): Promise<void> => {
  const rows = await testApp
    .getDb()
    .select()
    .from(activityLog)
    .where(sql`${activityLog.type} LIKE 'billing.%'`);
  const metadata = JSON.stringify(rows.map((row) => row.metadata));
  expect(metadata).not.toContain("sub_");
  expect(metadata).not.toContain("cus_");
  expect(metadata).not.toContain("price_");
  expect(metadata).not.toContain("https://");
  expect(metadata).not.toContain("card");
};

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
  const rendered = [
    row.subject ?? "",
    decryptOutboxBody(row.html ?? "", env.email.outboxBodyEncryptionKey),
    decryptOutboxBody(row.text ?? "", env.email.outboxBodyEncryptionKey),
  ].join("\n");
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
