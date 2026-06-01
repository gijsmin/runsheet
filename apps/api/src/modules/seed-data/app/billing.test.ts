import { describe, expect, it, vi } from "vitest";
import { seedAppBilling } from "./billing";

describe("seedAppBilling", () => {
  it("ensures a Free billing row without seeding Stripe-backed billing data", async () => {
    const seededBilling = {
      workspaceId: "workspace_1",
      planKey: "free",
      subscriptionStatus: "free",
    };
    const repos = {
      workspaceBilling: {
        ensureFreeForWorkspace: vi.fn().mockResolvedValue(seededBilling),
        setStripeCustomerId: vi.fn(),
        setStripeSubscriptionId: vi.fn(),
        syncStripeSubscription: vi.fn(),
      },
    };

    const result = await seedAppBilling(repos as never, {
      workspaceId: "workspace_1",
    });

    expect(repos.workspaceBilling.ensureFreeForWorkspace).toHaveBeenCalledWith({
      workspaceId: "workspace_1",
    });
    expect(repos.workspaceBilling.setStripeCustomerId).not.toHaveBeenCalled();
    expect(
      repos.workspaceBilling.setStripeSubscriptionId,
    ).not.toHaveBeenCalled();
    expect(
      repos.workspaceBilling.syncStripeSubscription,
    ).not.toHaveBeenCalled();
    expect(result).toBe(seededBilling);
  });
});
