import type { WorkspaceBilling } from "@runsheet/database";
import { describe, expect, it } from "vitest";
import { toWorkspaceBillingGraphQL } from "./mapper";

const baseBillingRow = (
  overrides: Partial<WorkspaceBilling> = {},
): WorkspaceBilling =>
  ({
    workspaceId: "workspace-1",
    planKey: "pro",
    billingInterval: "monthly",
    stripeCustomerId: "cus_mapper",
    stripeSubscriptionId: "sub_mapper",
    subscriptionStatus: "active",
    currentPeriodEnd: new Date("2026-06-21T10:00:00.000Z"),
    cancelAtPeriodEnd: false,
    overLimit: false,
    lastSyncedAt: new Date("2026-05-21T10:00:00.000Z"),
    pendingPlanKey: null,
    pendingInterval: null,
    pendingEffectiveAt: null,
    stripeSubscriptionScheduleId: null,
    billingEmail: null,
    paymentMethodBrand: null,
    paymentMethodLast4: null,
    paymentMethodExpMonth: null,
    paymentMethodExpYear: null,
    nextPaymentAttemptAt: null,
    billingSummarySyncedAt: null,
    createdAt: new Date("2026-05-01T10:00:00.000Z"),
    updatedAt: new Date("2026-05-21T10:00:00.000Z"),
    ...overrides,
  }) as WorkspaceBilling;

describe("billing mapper", () => {
  it("maps persisted billing summary fields to WorkspaceBilling", () => {
    const nextPaymentAttemptAt = new Date("2026-05-22T10:00:00.000Z");

    expect(
      toWorkspaceBillingGraphQL(
        baseBillingRow({
          billingEmail: "billing@example.com",
          paymentMethodBrand: "mastercard",
          paymentMethodLast4: "4444",
          paymentMethodExpMonth: 5,
          paymentMethodExpYear: 2028,
          nextPaymentAttemptAt,
        }),
      ),
    ).toMatchObject({
      billingEmail: "billing@example.com",
      defaultPaymentMethod: {
        brand: "mastercard",
        last4: "4444",
        expMonth: 5,
        expYear: 2028,
      },
      nextPaymentAttemptAt,
    });
  });

  it("does not emit a payment method summary without brand and last4", () => {
    expect(
      toWorkspaceBillingGraphQL(
        baseBillingRow({
          paymentMethodBrand: "visa",
          paymentMethodLast4: null,
        }),
      ).defaultPaymentMethod,
    ).toBeNull();

    expect(
      toWorkspaceBillingGraphQL(
        baseBillingRow({
          paymentMethodBrand: null,
          paymentMethodLast4: "4242",
        }),
      ).defaultPaymentMethod,
    ).toBeNull();
  });
});
