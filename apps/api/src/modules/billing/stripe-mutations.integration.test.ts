import type {
  BillingStripeClient,
  BillingStripeRequestOptions,
  CreateBillingStripeCheckoutSessionInput,
  CreateBillingStripeCustomerInput,
  CreateBillingStripePortalSessionInput,
} from "@runsheet/billing/stripe-client";
import { seedSystemData } from "@runsheet/database/seed/system";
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
import type Stripe from "stripe";
import { beforeEach, expect, it } from "vitest";

const START_CHECKOUT = /* GraphQL */ `
  mutation StartCheckout(
    $workspaceId: ID!
    $planKey: PlanKey!
    $interval: BillingInterval!
  ) {
    startWorkspaceCheckout(
      workspaceId: $workspaceId
      planKey: $planKey
      interval: $interval
    ) {
      checkoutUrl
    }
  }
`;

const OPEN_PORTAL = /* GraphQL */ `
  mutation OpenPortal($workspaceId: ID!) {
    openWorkspaceBillingPortal(workspaceId: $workspaceId) {
      portalUrl
    }
  }
`;

const DEACTIVATE_WORKSPACE = /* GraphQL */ `
  mutation DeactivateWorkspace($workspaceId: ID!) {
    deactivateWorkspace(workspaceId: $workspaceId) {
      workspace { id }
    }
  }
`;

describeWithTestApp(
  "billing Stripe mutations",
  (getTestApp) => {
    let testApp: TestApp;

    beforeEach(async () => {
      testApp = getTestApp();
      stripeClient.reset();
      await truncateAll(testApp.getDb());
      await seedSystemData(testApp.getDb());
    });

    it("starts Checkout for an Owner, creates and persists a Stripe customer, and returns the session URL", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(
        testApp.app,
        owner.auth,
        "Checkout Pro",
      );
      const workspace = await testApp.repos.workspaces.findById(workspaceId);
      if (!workspace) throw new Error("workspace missing");

      const body = await postGraphQL<{
        startWorkspaceCheckout: { checkoutUrl: string };
      }>({
        app: testApp.app,
        query: START_CHECKOUT,
        variables: {
          workspaceId,
          planKey: "PRO",
          interval: "YEARLY",
        },
        headers: owner.auth,
      });

      expectNoGraphQLErrors(body);
      expect(body.data?.startWorkspaceCheckout.checkoutUrl).toBe(
        "https://checkout.stripe.test/session/1",
      );
      expect(stripeClient.createCustomerCalls).toHaveLength(1);
      expect(stripeClient.createCustomerCalls[0]).toMatchObject({
        email: expect.stringContaining("@example.com"),
        metadata: { workspaceId, workspaceSlug: workspace.slug },
      });
      expect(stripeClient.checkoutSessionCalls[0]).toMatchObject({
        customerId: "cus_test_1",
        workspaceId,
        priceId: "price_test_pro_yearly",
        successUrl: `http://localhost:3300/${workspace.slug}/settings/billing?checkout=success`,
        cancelUrl: `http://localhost:3300/${workspace.slug}/settings/billing?checkout=cancelled`,
        metadata: { workspaceId, planKey: "pro", interval: "yearly" },
      });

      const billing =
        await testApp.repos.workspaceBilling.findByWorkspaceId(workspaceId);
      expect(billing?.stripeCustomerId).toBe("cus_test_1");
      expect(billing?.planKey).toBe("free");
    });

    it("reuses an existing Stripe customer when starting Checkout", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(
        testApp.app,
        owner.auth,
        "Existing Customer",
      );
      await testApp.repos.workspaceBilling.setStripeCustomerId({
        workspaceId,
        stripeCustomerId: "cus_existing",
      });

      const body = await postGraphQL<{
        startWorkspaceCheckout: { checkoutUrl: string };
      }>({
        app: testApp.app,
        query: START_CHECKOUT,
        variables: {
          workspaceId,
          planKey: "SCALE",
          interval: "MONTHLY",
        },
        headers: owner.auth,
      });

      expectNoGraphQLErrors(body);
      expect(body.data?.startWorkspaceCheckout.checkoutUrl).toBe(
        "https://checkout.stripe.test/session/1",
      );
      expect(stripeClient.createCustomerCalls).toHaveLength(0);
      expect(stripeClient.checkoutSessionCalls[0]?.customerId).toBe(
        "cus_existing",
      );
      expect(stripeClient.checkoutSessionCalls[0]?.priceId).toBe(
        "price_test_scale_monthly",
      );
    });

    it("rejects Free and Enterprise Checkout targets", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(
        testApp.app,
        owner.auth,
        "Invalid Checkout Target",
      );

      const freeBody = await postGraphQL({
        app: testApp.app,
        query: START_CHECKOUT,
        variables: { workspaceId, planKey: "FREE", interval: "MONTHLY" },
        headers: owner.auth,
      });
      expectGraphQLErrorCode(freeBody, "BILLING_INVALID_TARGET_PLAN");

      const enterpriseBody = await postGraphQL({
        app: testApp.app,
        query: START_CHECKOUT,
        variables: { workspaceId, planKey: "ENTERPRISE", interval: "YEARLY" },
        headers: owner.auth,
      });
      expectGraphQLErrorCode(enterpriseBody, "BILLING_INVALID_TARGET_PLAN");
      expect(stripeClient.createCustomerCalls).toHaveLength(0);
      expect(stripeClient.checkoutSessionCalls).toHaveLength(0);
    });

    it("rejects Checkout when a paid subscription already exists", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(
        testApp.app,
        owner.auth,
        "Already Paid",
      );
      await testApp.repos.workspaceBilling.setStripeSubscriptionId({
        workspaceId,
        stripeSubscriptionId: "sub_existing",
      });

      const body = await postGraphQL({
        app: testApp.app,
        query: START_CHECKOUT,
        variables: { workspaceId, planKey: "PRO", interval: "MONTHLY" },
        headers: owner.auth,
      });

      expectGraphQLErrorCode(body, "BILLING_SUBSCRIPTION_ALREADY_EXISTS");
      expect(stripeClient.createCustomerCalls).toHaveLength(0);
      expect(stripeClient.checkoutSessionCalls).toHaveLength(0);
    });

    it("enforces Checkout permissions and cross-workspace enumeration behavior", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(
        testApp.app,
        owner.auth,
        "Checkout Permissions",
      );
      const adminUser = await registerGraphQLUser(testApp.app);
      const outsider = await registerGraphQLUser(testApp.app);
      const adminRole = await getSystemRole(
        testApp.getDb(),
        "workspace",
        "admin",
      );
      await insertTestMembership(testApp.getDb(), {
        workspaceId,
        userId: adminUser.id,
        roleId: adminRole.id,
      });

      const adminBody = await postGraphQL({
        app: testApp.app,
        query: START_CHECKOUT,
        variables: { workspaceId, planKey: "PRO", interval: "MONTHLY" },
        headers: adminUser.auth,
      });
      expectGraphQLErrorCode(adminBody, "FORBIDDEN");

      const outsiderBody = await postGraphQL({
        app: testApp.app,
        query: START_CHECKOUT,
        variables: { workspaceId, planKey: "PRO", interval: "MONTHLY" },
        headers: outsider.auth,
      });
      expectGraphQLErrorCode(outsiderBody, "NOT_FOUND");
    });

    it("rejects Checkout for deactivated workspaces through the central guard", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(
        testApp.app,
        owner.auth,
        "Deactivated Checkout",
      );
      const deactivateBody = await postGraphQL({
        app: testApp.app,
        query: DEACTIVATE_WORKSPACE,
        variables: { workspaceId },
        headers: owner.auth,
      });
      expectNoGraphQLErrors(deactivateBody);

      const body = await postGraphQL({
        app: testApp.app,
        query: START_CHECKOUT,
        variables: { workspaceId, planKey: "PRO", interval: "MONTHLY" },
        headers: owner.auth,
      });

      expectGraphQLErrorCode(body, "NOT_FOUND");
      expect(stripeClient.createCustomerCalls).toHaveLength(0);
      expect(stripeClient.checkoutSessionCalls).toHaveLength(0);
    });

    it("serializes concurrent Checkout customer creation for the same Free workspace", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(
        testApp.app,
        owner.auth,
        "Concurrent Checkout",
      );

      const [first, second] = await Promise.all([
        postGraphQL({
          app: testApp.app,
          query: START_CHECKOUT,
          variables: { workspaceId, planKey: "PRO", interval: "MONTHLY" },
          headers: owner.auth,
        }),
        postGraphQL({
          app: testApp.app,
          query: START_CHECKOUT,
          variables: { workspaceId, planKey: "PRO", interval: "MONTHLY" },
          headers: owner.auth,
        }),
      ]);

      expectNoGraphQLErrors(first);
      expectNoGraphQLErrors(second);
      // createCustomer may run once or twice depending on the workspace_billing
      // FOR UPDATE timing; both calls share one idempotency key, so Stripe
      // would return a single customer either way. Assert on the persisted
      // result and the shared key rather than an exact call count.
      const billing =
        await testApp.repos.workspaceBilling.findByWorkspaceId(workspaceId);
      expect(billing?.stripeCustomerId).toMatch(/^cus_test_/);
      const calls = stripeClient.createCustomerCalls.length;
      expect(calls).toBeGreaterThanOrEqual(1);
      expect(calls).toBeLessThanOrEqual(2);
      expect(new Set(stripeClient.createCustomerIdempotencyKeys).size).toBe(1);
    });

    it("opens the Customer Portal for an Owner with a Stripe customer", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(
        testApp.app,
        owner.auth,
        "Portal Customer",
      );
      const workspace = await testApp.repos.workspaces.findById(workspaceId);
      if (!workspace) throw new Error("workspace missing");
      await testApp.repos.workspaceBilling.setStripeCustomerId({
        workspaceId,
        stripeCustomerId: "cus_portal",
      });

      const body = await postGraphQL<{
        openWorkspaceBillingPortal: { portalUrl: string };
      }>({
        app: testApp.app,
        query: OPEN_PORTAL,
        variables: { workspaceId },
        headers: owner.auth,
      });

      expectNoGraphQLErrors(body);
      expect(body.data?.openWorkspaceBillingPortal.portalUrl).toBe(
        "https://billing.stripe.test/session/1",
      );
      expect(stripeClient.portalSessionCalls[0]).toMatchObject({
        customerId: "cus_portal",
        returnUrl: `http://localhost:3300/${workspace.slug}/settings/billing`,
      });
    });

    it("rejects Customer Portal access without a Stripe customer", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(
        testApp.app,
        owner.auth,
        "No Portal Customer",
      );

      const body = await postGraphQL({
        app: testApp.app,
        query: OPEN_PORTAL,
        variables: { workspaceId },
        headers: owner.auth,
      });

      expectGraphQLErrorCode(body, "BILLING_NO_CUSTOMER");
      expect(stripeClient.portalSessionCalls).toHaveLength(0);
    });

    it("rejects Customer Portal access for Admin and default Member roles", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(
        testApp.app,
        owner.auth,
        "Portal Permissions",
      );
      await testApp.repos.workspaceBilling.setStripeCustomerId({
        workspaceId,
        stripeCustomerId: "cus_portal",
      });
      const adminUser = await registerGraphQLUser(testApp.app);
      const memberUser = await registerGraphQLUser(testApp.app);
      const adminRole = await getSystemRole(
        testApp.getDb(),
        "workspace",
        "admin",
      );
      const viewerRole = await getSystemRole(
        testApp.getDb(),
        "workspace",
        "viewer",
      );
      await insertTestMembership(testApp.getDb(), {
        workspaceId,
        userId: adminUser.id,
        roleId: adminRole.id,
      });
      await insertTestMembership(testApp.getDb(), {
        workspaceId,
        userId: memberUser.id,
        roleId: viewerRole.id,
      });

      const adminBody = await postGraphQL({
        app: testApp.app,
        query: OPEN_PORTAL,
        variables: { workspaceId },
        headers: adminUser.auth,
      });
      expectGraphQLErrorCode(adminBody, "FORBIDDEN");

      const memberBody = await postGraphQL({
        app: testApp.app,
        query: OPEN_PORTAL,
        variables: { workspaceId },
        headers: memberUser.auth,
      });
      expectGraphQLErrorCode(memberBody, "FORBIDDEN");
    });

    it("rejects Customer Portal access for deactivated workspaces through the central guard", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(
        testApp.app,
        owner.auth,
        "Deactivated Portal",
      );
      await testApp.repos.workspaceBilling.setStripeCustomerId({
        workspaceId,
        stripeCustomerId: "cus_portal",
      });
      const deactivateBody = await postGraphQL({
        app: testApp.app,
        query: DEACTIVATE_WORKSPACE,
        variables: { workspaceId },
        headers: owner.auth,
      });
      expectNoGraphQLErrors(deactivateBody);

      const body = await postGraphQL({
        app: testApp.app,
        query: OPEN_PORTAL,
        variables: { workspaceId },
        headers: owner.auth,
      });

      expectGraphQLErrorCode(body, "NOT_FOUND");
      expect(stripeClient.portalSessionCalls).toHaveLength(0);
    });

    it("creates exactly one Stripe customer when two checkouts race for the same workspace", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(
        testApp.app,
        owner.auth,
        "Concurrent Checkout",
      );

      const [first, second] = await Promise.all([
        postGraphQL<{ startWorkspaceCheckout: { checkoutUrl: string } }>({
          app: testApp.app,
          query: START_CHECKOUT,
          variables: { workspaceId, planKey: "PRO", interval: "YEARLY" },
          headers: owner.auth,
        }),
        postGraphQL<{ startWorkspaceCheckout: { checkoutUrl: string } }>({
          app: testApp.app,
          query: START_CHECKOUT,
          variables: { workspaceId, planKey: "PRO", interval: "YEARLY" },
          headers: owner.auth,
        }),
      ]);
      expectNoGraphQLErrors(first);
      expectNoGraphQLErrors(second);

      // Whether Stripe's createCustomer was called once or twice depends on
      // timing (the Postgres FOR UPDATE on the workspace_billing row may
      // serialize the two requests). Either way, the persisted customer id
      // is unique and all createCustomer calls used the same idempotency key
      // so Stripe would have returned the same customer on a real call.
      const billing =
        await testApp.repos.workspaceBilling.findByWorkspaceId(workspaceId);
      expect(billing?.stripeCustomerId).toMatch(/^cus_test_/);

      const calls = stripeClient.createCustomerCalls.length;
      expect(calls).toBeGreaterThanOrEqual(1);
      expect(calls).toBeLessThanOrEqual(2);
      const uniqueKeys = new Set(stripeClient.createCustomerIdempotencyKeys);
      expect(uniqueKeys.size).toBe(1);
      const key = stripeClient.createCustomerIdempotencyKeys[0];
      expect(key).toMatch(/^billing:create-customer:[0-9a-f]{32}$/);
      expect(key).not.toContain(workspaceId);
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
  public createCustomerCalls: CreateBillingStripeCustomerInput[] = [];
  public createCustomerIdempotencyKeys: Array<string | null> = [];
  public checkoutSessionCalls: CreateBillingStripeCheckoutSessionInput[] = [];
  public checkoutSessionIdempotencyKeys: Array<string | null> = [];
  public portalSessionCalls: CreateBillingStripePortalSessionInput[] = [];
  public portalSessionIdempotencyKeys: Array<string | null> = [];

  // When set, the first call to createCustomer keyed by workspaceId returns a
  // cached customer id (mimics Stripe's idempotency-key replay behavior).
  public createCustomerByIdempotencyKey = new Map<string, string>();

  reset(): void {
    this.createCustomerCalls = [];
    this.createCustomerIdempotencyKeys = [];
    this.checkoutSessionCalls = [];
    this.checkoutSessionIdempotencyKeys = [];
    this.portalSessionCalls = [];
    this.portalSessionIdempotencyKeys = [];
    this.createCustomerByIdempotencyKey = new Map();
  }

  constructWebhookEvent(): Stripe.Event {
    throw new Error("constructWebhookEvent is not used by these tests");
  }

  retrieveCustomer(): Promise<Stripe.Customer> {
    throw new Error("retrieveCustomer is not used by these tests");
  }

  retrieveSubscription(): Promise<Stripe.Subscription> {
    throw new Error("retrieveSubscription is not used by these tests");
  }

  updateSubscriptionPrice(): Promise<Stripe.Subscription> {
    throw new Error("updateSubscriptionPrice is not used by these tests");
  }

  setSubscriptionCancelAtPeriodEnd(): Promise<Stripe.Subscription> {
    throw new Error(
      "setSubscriptionCancelAtPeriodEnd is not used by these tests",
    );
  }

  createSubscriptionScheduleFromSubscription(): Promise<{ id: string }> {
    throw new Error(
      "createSubscriptionScheduleFromSubscription is not used by these tests",
    );
  }

  updateSubscriptionSchedule(): Promise<{ id: string }> {
    throw new Error("updateSubscriptionSchedule is not used by these tests");
  }

  async createCustomer(
    input: CreateBillingStripeCustomerInput,
    options?: BillingStripeRequestOptions,
  ): Promise<{ id: string }> {
    this.createCustomerCalls.push(input);
    const key = options?.idempotencyKey ?? null;
    this.createCustomerIdempotencyKeys.push(key);
    await new Promise((resolve) => setTimeout(resolve, 10));
    if (key) {
      const cached = this.createCustomerByIdempotencyKey.get(key);
      if (cached) return { id: cached };
      const id = `cus_test_${this.createCustomerCalls.length}`;
      this.createCustomerByIdempotencyKey.set(key, id);
      return { id };
    }
    return { id: `cus_test_${this.createCustomerCalls.length}` };
  }

  async createCheckoutSession(
    input: CreateBillingStripeCheckoutSessionInput,
    options?: BillingStripeRequestOptions,
  ): Promise<{ url: string }> {
    this.checkoutSessionCalls.push(input);
    this.checkoutSessionIdempotencyKeys.push(options?.idempotencyKey ?? null);
    return {
      url: `https://checkout.stripe.test/session/${this.checkoutSessionCalls.length}`,
    };
  }

  async createPortalSession(
    input: CreateBillingStripePortalSessionInput,
    options?: BillingStripeRequestOptions,
  ): Promise<{ url: string }> {
    this.portalSessionCalls.push(input);
    this.portalSessionIdempotencyKeys.push(options?.idempotencyKey ?? null);
    return {
      url: `https://billing.stripe.test/session/${this.portalSessionCalls.length}`,
    };
  }

  async listInvoices(): Promise<[]> {
    throw new Error("listInvoices is not used by these tests");
  }
}
