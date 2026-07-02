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
import { activityLog } from "@runsheet/database";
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
import { sql } from "drizzle-orm";
import type Stripe from "stripe";
import { beforeEach, expect, it } from "vitest";

const BILLING_INVOICES = /* GraphQL */ `
  query BillingInvoices($workspaceId: ID!, $first: Int, $after: String) {
    workspaceBillingInvoices(
      workspaceId: $workspaceId
      first: $first
      after: $after
    ) {
      edges {
        cursor
        node {
          id
          amountDueCents
          currency
          status
          createdAt
          hostedInvoiceUrl
          invoicePdfUrl
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`;

type BillingInvoicesBody = {
  workspaceBillingInvoices: {
    edges: Array<{
      cursor: string;
      node: {
        id: string;
        amountDueCents: number;
        currency: string;
        status: string;
        createdAt: string;
        hostedInvoiceUrl: string | null;
        invoicePdfUrl: string | null;
      };
    }>;
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
  };
};

describeWithTestApp(
  "workspaceBillingInvoices",
  (getTestApp) => {
    let testApp: TestApp;

    beforeEach(async () => {
      testApp = getTestApp();
      stripeClient.reset();
      await truncateAll(testApp.getDb());
      await seedSystemData(testApp.getDb());
    });

    it("allows Owner, Admin, and custom invoice viewers while rejecting Member and outsiders", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(
        testApp.app,
        owner.auth,
        "Invoice Permissions",
      );
      await testApp.repos.workspaceBilling.setStripeCustomerId({
        workspaceId,
        stripeCustomerId: "cus_permissions",
      });
      stripeClient.invoices = [invoice("in_permissions", 1000, "paid")];

      const admin = await registerGraphQLUser(testApp.app);
      const member = await registerGraphQLUser(testApp.app);
      const custom = await registerGraphQLUser(testApp.app);
      const outsider = await registerGraphQLUser(testApp.app);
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
      const customRole = await testApp.repos.roles.createCustom({
        workspaceId,
        scope: "workspace",
        name: "Invoice viewer",
        permissions: ["workspace.billing.view_invoices"],
      });

      await insertTestMembership(testApp.getDb(), {
        workspaceId,
        userId: admin.id,
        roleId: adminRole.id,
      });
      await insertTestMembership(testApp.getDb(), {
        workspaceId,
        userId: member.id,
        roleId: viewerRole.id,
      });
      await insertTestMembership(testApp.getDb(), {
        workspaceId,
        userId: custom.id,
        roleId: customRole.id,
      });

      const ownerBody = await queryInvoices(testApp, {
        workspaceId,
        headers: owner.auth,
      });
      const adminBody = await queryInvoices(testApp, {
        workspaceId,
        headers: admin.auth,
      });
      const customBody = await queryInvoices(testApp, {
        workspaceId,
        headers: custom.auth,
      });
      const memberBody = await queryInvoices(testApp, {
        workspaceId,
        headers: member.auth,
      });
      const outsiderBody = await queryInvoices(testApp, {
        workspaceId,
        headers: outsider.auth,
      });

      expectNoGraphQLErrors(ownerBody);
      expectNoGraphQLErrors(adminBody);
      expectNoGraphQLErrors(customBody);
      expectGraphQLErrorCode(memberBody, "FORBIDDEN");
      expectGraphQLErrorCode(outsiderBody, "NOT_FOUND");
    });

    it("returns an empty connection and does not call Stripe for Free/no-customer workspaces", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(
        testApp.app,
        owner.auth,
        "Free Invoices",
      );

      const body = await queryInvoices(testApp, {
        workspaceId,
        headers: owner.auth,
      });

      expectNoGraphQLErrors(body);
      expect(body.data?.workspaceBillingInvoices).toEqual({
        edges: [],
        pageInfo: { hasNextPage: false, endCursor: null },
      });
      expect(stripeClient.listInvoicesCalls).toHaveLength(0);
    });

    it("maps Stripe invoices, paginates with first plus one, and returns no totalCount field", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(
        testApp.app,
        owner.auth,
        "Paid Invoices",
      );
      await testApp.repos.workspaceBilling.setStripeCustomerId({
        workspaceId,
        stripeCustomerId: "cus_paid",
      });
      stripeClient.invoices = [
        invoice("in_1", 5000, "paid"),
        invoice("in_2", 2500, "open"),
        invoice("in_3", 1000, "draft"),
      ];

      const body = await queryInvoices(testApp, {
        workspaceId,
        first: 2,
        headers: owner.auth,
      });

      expectNoGraphQLErrors(body);
      expect(stripeClient.listInvoicesCalls).toEqual([
        { customerId: "cus_paid", limit: 3 },
      ]);
      const connection = body.data?.workspaceBillingInvoices;
      expect(connection?.edges).toHaveLength(2);
      expect(connection?.pageInfo.hasNextPage).toBe(true);
      expect(connection?.pageInfo.endCursor).toBe(connection?.edges[1]?.cursor);
      expect(connection).not.toHaveProperty("totalCount");
      expect(connection?.edges[0]?.node).toMatchObject({
        amountDueCents: 5000,
        currency: "eur",
        status: "paid",
        createdAt: "2026-05-20T10:00:00.000Z",
        hostedInvoiceUrl: "https://stripe.example/in_1",
        invoicePdfUrl: "https://stripe.example/in_1.pdf",
      });
      expect(connection?.edges[0]?.cursor).not.toContain("in_1");
      expect(connection?.edges[0]?.node.id).not.toContain("in_1");
    });

    it("handles after cursors, invalid cursors, max page size, and writes no billing activity", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(
        testApp.app,
        owner.auth,
        "Paged Invoices",
      );
      await testApp.repos.workspaceBilling.setStripeCustomerId({
        workspaceId,
        stripeCustomerId: "cus_paged",
      });
      stripeClient.invoices = [
        invoice("in_1", 5000, "paid"),
        invoice("in_2", 2500, "open"),
        invoice("in_3", 1000, "draft"),
      ];

      const firstPage = await queryInvoices(testApp, {
        workspaceId,
        first: 1,
        headers: owner.auth,
      });
      expectNoGraphQLErrors(firstPage);
      const cursor =
        firstPage.data?.workspaceBillingInvoices.pageInfo.endCursor;
      if (!cursor) throw new Error("expected end cursor");

      const secondPage = await queryInvoices(testApp, {
        workspaceId,
        first: 1,
        after: cursor,
        headers: owner.auth,
      });
      expectNoGraphQLErrors(secondPage);
      expect(
        secondPage.data?.workspaceBillingInvoices.edges[0]?.node,
      ).toMatchObject({
        amountDueCents: 2500,
        status: "open",
      });
      expect(stripeClient.listInvoicesCalls.at(-1)).toEqual({
        customerId: "cus_paged",
        limit: 2,
        startingAfter: "in_1",
      });

      const invalidCursor = await queryInvoices(testApp, {
        workspaceId,
        first: 1,
        after: "not-a-valid-cursor",
        headers: owner.auth,
      });
      expectGraphQLErrorCode(invalidCursor, "INVALID_INPUT");

      await queryInvoices(testApp, {
        workspaceId,
        first: 999,
        headers: owner.auth,
      });
      expect(stripeClient.listInvoicesCalls.at(-1)).toEqual({
        customerId: "cus_paged",
        limit: 26,
      });

      // Default page size is ten visible nodes plus one lookahead.
      await queryInvoices(testApp, { workspaceId, headers: owner.auth });
      expect(stripeClient.listInvoicesCalls.at(-1)).toEqual({
        customerId: "cus_paged",
        limit: 11,
      });

      const billingActivities = await testApp
        .getDb()
        .select()
        .from(activityLog)
        .where(sql`${activityLog.type} LIKE 'billing.%'`);
      expect(billingActivities).toHaveLength(0);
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
  public invoices: FakeInvoice[] = [];
  public listInvoicesCalls: Array<{
    customerId: string;
    limit: number;
    startingAfter?: string;
  }> = [];

  reset(): void {
    this.invoices = [];
    this.listInvoicesCalls = [];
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

  createCustomer(
    _input: CreateBillingStripeCustomerInput,
    _options?: BillingStripeRequestOptions,
  ): Promise<{ id: string }> {
    throw new Error("createCustomer is not used by these tests");
  }

  createCheckoutSession(
    _input: CreateBillingStripeCheckoutSessionInput,
    _options?: BillingStripeRequestOptions,
  ): Promise<{ url: string }> {
    throw new Error("createCheckoutSession is not used by these tests");
  }

  createPortalSession(
    _input: CreateBillingStripePortalSessionInput,
    _options?: BillingStripeRequestOptions,
  ): Promise<{ url: string }> {
    throw new Error("createPortalSession is not used by these tests");
  }

  async listInvoices(input: {
    customerId: string;
    limit: number;
    startingAfter?: string;
  }): Promise<FakeInvoice[]> {
    this.listInvoicesCalls.push(input);
    const startIndex = input.startingAfter
      ? this.invoices.findIndex(
          (item) => item.stripeInvoiceId === input.startingAfter,
        ) + 1
      : 0;
    return this.invoices.slice(
      Math.max(startIndex, 0),
      startIndex + input.limit,
    );
  }
}

type FakeInvoice = ReturnType<typeof invoice>;

const invoice = (id: string, amountDueCents: number, status: string) => ({
  stripeInvoiceId: id,
  amountDueCents,
  currency: "eur",
  status,
  createdAt: new Date("2026-05-20T10:00:00.000Z"),
  hostedInvoiceUrl: `https://stripe.example/${id}`,
  invoicePdfUrl: `https://stripe.example/${id}.pdf`,
});

const queryInvoices = (
  testApp: TestApp,
  args: {
    workspaceId: string;
    first?: number;
    after?: string;
    headers: Record<string, string>;
  },
) =>
  postGraphQL<BillingInvoicesBody>({
    app: testApp.app,
    query: BILLING_INVOICES,
    variables: {
      workspaceId: args.workspaceId,
      first: args.first ?? null,
      after: args.after ?? null,
    },
    headers: args.headers,
  });
