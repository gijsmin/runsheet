import type { Repositories, WorkspaceBilling } from "../../index";

const DAY_MS = 24 * 60 * 60 * 1000;

export type SeedBillingResult = {
  billing: WorkspaceBilling;
  /** True when this run moved the workspace from Free to Pro. */
  upgraded: boolean;
};

/**
 * Puts the seed workspace on the Pro plan so it supports the seeded attendee
 * volume (Pro = 750 attendees/event). Ensures a Free row first, then syncs Pro
 * unless already on Pro (idempotent). Stripe identifiers are deterministic seed
 * strings — invoice history remains live Stripe data.
 */
export const seedAppBilling = async (
  repos: Repositories,
  args: { workspaceId: string },
): Promise<SeedBillingResult> => {
  const existing = await repos.workspaceBilling.ensureFreeForWorkspace({
    workspaceId: args.workspaceId,
  });
  if (existing.planKey === "pro") return { billing: existing, upgraded: false };

  const suffix = args.workspaceId.replace(/-/g, "").slice(0, 16);
  const billing = await repos.workspaceBilling.syncStripeSubscription({
    workspaceId: args.workspaceId,
    stripeCustomerId: `cus_seed_${suffix}`,
    stripeSubscriptionId: `sub_seed_${suffix}`,
    planKey: "pro",
    billingInterval: "monthly",
    subscriptionStatus: "active",
    currentPeriodEnd: new Date(Date.now() + 25 * DAY_MS),
    cancelAtPeriodEnd: false,
  });
  return { billing, upgraded: true };
};
