import { describe, expect, it, vi } from "vitest";
import { seedAppBilling } from "./billing";

describe("seedAppBilling", () => {
  it("upgrades a fresh workspace from Free to Pro", async () => {
    const freeRow = {
      workspaceId: "workspace_1",
      planKey: "free",
      subscriptionStatus: "free",
    };
    const proRow = {
      workspaceId: "workspace_1",
      planKey: "pro",
      subscriptionStatus: "active",
    };
    const repos = {
      workspaceBilling: {
        ensureFreeForWorkspace: vi.fn().mockResolvedValue(freeRow),
        syncStripeSubscription: vi.fn().mockResolvedValue(proRow),
      },
    };

    const result = await seedAppBilling(repos as never, {
      workspaceId: "workspace_1",
    });

    expect(repos.workspaceBilling.ensureFreeForWorkspace).toHaveBeenCalledWith({
      workspaceId: "workspace_1",
    });
    expect(repos.workspaceBilling.syncStripeSubscription).toHaveBeenCalledWith(
      expect.objectContaining({
        workspaceId: "workspace_1",
        planKey: "pro",
        billingInterval: "monthly",
        subscriptionStatus: "active",
      }),
    );
    expect(result).toEqual({ billing: proRow, upgraded: true });
  });

  it("is idempotent — does not re-sync a workspace already on Pro", async () => {
    const proRow = {
      workspaceId: "workspace_1",
      planKey: "pro",
      subscriptionStatus: "active",
    };
    const repos = {
      workspaceBilling: {
        ensureFreeForWorkspace: vi.fn().mockResolvedValue(proRow),
        syncStripeSubscription: vi.fn(),
      },
    };

    const result = await seedAppBilling(repos as never, {
      workspaceId: "workspace_1",
    });

    expect(
      repos.workspaceBilling.syncStripeSubscription,
    ).not.toHaveBeenCalled();
    expect(result).toEqual({ billing: proRow, upgraded: false });
  });
});
