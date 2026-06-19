import { events } from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { truncateAll } from "@test/helpers/db";
import { createGraphQLEvent } from "@test/helpers/events";
import {
  createGraphQLWorkspace,
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { getSystemRole, insertTestMembership } from "@test/helpers/workspaces";
import { beforeEach, expect, it } from "vitest";

const PLAN_CATALOG = /* GraphQL */ `
  query PlanCatalog {
    planCatalog {
      key
      displayName
      yearlyMonthlyPriceCents
      monthlyPriceCents
      currency
      limits {
        activeEvents
        attendeesPerEvent
        guestlistsPerEvent
        partnerOrdersPerEvent
        workspaceUsers
      }
      features {
        basicCheckIn
        advancedRolesAndPermissions
        sso
      }
    }
  }
`;

const BILLING_READS = /* GraphQL */ `
  query BillingReads($workspaceId: ID!) {
    workspaceBilling(workspaceId: $workspaceId) {
      workspaceId
      planKey
      billingInterval
      subscriptionStatus
      cancelAtPeriodEnd
      overLimit
      billingEmail
      defaultPaymentMethod { brand last4 expMonth expYear }
      nextPaymentAttemptAt
    }
    workspaceBillingUsage(workspaceId: $workspaceId) {
      workspaceId
      usagePeriodStart
      largestEventName
      activeEventsUsed
      activeEventsLimit
      workspaceUsersUsed
      workspaceUsersLimit
      largestEventAttendeesUsed
      largestEventGuestlistsUsed
      largestEventPartnerOrdersUsed
    }
  }
`;

describeWithTestApp("billing read models", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
  });

  it("returns the public plan catalog without authentication", async () => {
    const body = await postGraphQL<{
      planCatalog: Array<{
        key: string;
        yearlyMonthlyPriceCents: number;
        monthlyPriceCents: number;
        limits: { workspaceUsers: number | null };
        features: {
          basicCheckIn: boolean;
          advancedRolesAndPermissions: boolean;
          sso: boolean;
        };
      }>;
    }>({ app: testApp.app, query: PLAN_CATALOG });

    expectNoGraphQLErrors(body);
    // The public planCatalog query only exposes self-service plans;
    // Enterprise is contact-only and intentionally excluded.
    expect(body.data?.planCatalog.map((plan) => plan.key)).toEqual([
      "FREE",
      "PRO",
      "SCALE",
    ]);
    expect(body.data?.planCatalog[1]?.yearlyMonthlyPriceCents).toBe(4900);
    expect(body.data?.planCatalog[2]?.monthlyPriceCents).toBe(19900);
    expect(body.data?.planCatalog[0]?.limits.workspaceUsers).toBe(1);
    expect(
      body.data?.planCatalog[2]?.features.advancedRolesAndPermissions,
    ).toBe(true);
  });

  it("returns Free billing state and display-only usage counts for an Owner", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(
      testApp.app,
      owner.auth,
      "Billing Reads",
    );
    const extraUser = await registerGraphQLUser(testApp.app);
    const viewerRole = await getSystemRole(
      testApp.getDb(),
      "workspace",
      "viewer",
    );
    await insertTestMembership(testApp.getDb(), {
      workspaceId,
      userId: extraUser.id,
      roleId: viewerRole.id,
    });

    const keep = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId,
      name: "Counted",
    });
    await testApp.getDb().insert(events).values({
      workspaceId,
      name: "Archived",
      slug: "archived",
      timezone: "Europe/Amsterdam",
      status: "archived",
      archivedAt: new Date(),
    });

    const body = await postGraphQL<{
      workspaceBilling: {
        workspaceId: string;
        planKey: string;
        billingInterval: string | null;
        subscriptionStatus: string;
        cancelAtPeriodEnd: boolean;
        overLimit: boolean;
        billingEmail: string | null;
        defaultPaymentMethod: unknown | null;
        nextPaymentAttemptAt: string | null;
      };
      workspaceBillingUsage: {
        usagePeriodStart: string;
        largestEventName: string | null;
        activeEventsUsed: number;
        activeEventsLimit: number | null;
        workspaceUsersUsed: number;
        workspaceUsersLimit: number | null;
        largestEventAttendeesUsed: number;
      };
    }>({
      app: testApp.app,
      query: BILLING_READS,
      variables: { workspaceId },
      headers: owner.auth,
    });

    expectNoGraphQLErrors(body);
    expect(keep.id).toBeTruthy();
    expect(body.data?.workspaceBilling).toMatchObject({
      workspaceId,
      planKey: "FREE",
      billingInterval: null,
      subscriptionStatus: "FREE",
      cancelAtPeriodEnd: false,
      // The workspace has 2 members on the 1-seat Free plan, so the recomputed
      // over-limit flag is set (workspaceUsersUsed: 2 > workspaceUsersLimit: 1).
      overLimit: true,
      billingEmail: null,
      defaultPaymentMethod: null,
      nextPaymentAttemptAt: null,
    });
    expect(body.data?.workspaceBillingUsage).toMatchObject({
      activeEventsUsed: 1,
      activeEventsLimit: 1,
      workspaceUsersUsed: 2,
      workspaceUsersLimit: 1,
      largestEventAttendeesUsed: 0,
      largestEventName: null,
    });
    expect(typeof body.data?.workspaceBillingUsage.usagePeriodStart).toBe(
      "string",
    );
    expect(
      Number.isNaN(
        Date.parse(body.data?.workspaceBillingUsage.usagePeriodStart ?? ""),
      ),
    ).toBe(false);
  });

  it("returns persisted billing summary fields without live Stripe reads", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(
      testApp.app,
      owner.auth,
      "Billing Summary",
    );
    const nextPaymentAttemptAt = new Date("2026-05-22T10:00:00.000Z");
    await testApp.repos.workspaceBilling.syncStripeSubscription({
      workspaceId,
      stripeCustomerId: "cus_summary",
      stripeSubscriptionId: "sub_summary",
      planKey: "pro",
      billingInterval: "monthly",
      subscriptionStatus: "past_due",
      currentPeriodEnd: new Date("2026-06-22T10:00:00.000Z"),
      cancelAtPeriodEnd: false,
    });
    await testApp.repos.workspaceBilling.updateBillingSummary({
      workspaceId,
      expectedStripeCustomerId: "cus_summary",
      expectedStripeSubscriptionId: "sub_summary",
      billingEmail: "billing@example.com",
      paymentMethod: {
        brand: "mastercard",
        last4: "4444",
        expMonth: 5,
        expYear: 2028,
      },
      nextPaymentAttemptAt,
      syncedAt: new Date("2026-05-21T10:00:00.000Z"),
    });

    const body = await postGraphQL<{
      workspaceBilling: {
        billingEmail: string | null;
        defaultPaymentMethod: {
          brand: string;
          last4: string;
          expMonth: number | null;
          expYear: number | null;
        } | null;
        nextPaymentAttemptAt: string | null;
      };
    }>({
      app: testApp.app,
      query: BILLING_READS,
      variables: { workspaceId },
      headers: owner.auth,
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.workspaceBilling.billingEmail).toBe(
      "billing@example.com",
    );
    expect(body.data?.workspaceBilling.defaultPaymentMethod).toEqual({
      brand: "mastercard",
      last4: "4444",
      expMonth: 5,
      expYear: 2028,
    });
    expect(body.data?.workspaceBilling.nextPaymentAttemptAt).toBe(
      nextPaymentAttemptAt.toISOString(),
    );
  });

  it("allows Admin read access but rejects default Viewer billing access", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(
      testApp.app,
      owner.auth,
      "Billing Permissions",
    );
    const adminUser = await registerGraphQLUser(testApp.app);
    const viewerUser = await registerGraphQLUser(testApp.app);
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
      userId: viewerUser.id,
      roleId: viewerRole.id,
    });

    const adminBody = await postGraphQL({
      app: testApp.app,
      query: BILLING_READS,
      variables: { workspaceId },
      headers: adminUser.auth,
    });
    expectNoGraphQLErrors(adminBody);

    const viewerBody = await postGraphQL({
      app: testApp.app,
      query: BILLING_READS,
      variables: { workspaceId },
      headers: viewerUser.auth,
    });
    expectGraphQLErrorCode(viewerBody, "FORBIDDEN");
  });
});
