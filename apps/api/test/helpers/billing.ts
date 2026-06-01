import type { TestApp } from "./app";
import { type AuthHeaders, createGraphQLWorkspace } from "./graphql";

/** Upgrades a workspace to an active Pro/monthly subscription so it can exceed
 * Free-plan limits (e.g. invite a second workspace user). */
export const markWorkspacePro = async (
  testApp: TestApp,
  workspaceId: string,
): Promise<void> => {
  await testApp.repos.workspaceBilling.syncStripeSubscription({
    workspaceId,
    stripeCustomerId: `cus_${workspaceId.slice(0, 12)}`,
    stripeSubscriptionId: `sub_${workspaceId.slice(0, 12)}`,
    planKey: "pro",
    billingInterval: "monthly",
    subscriptionStatus: "active",
    currentPeriodEnd: new Date(Date.now() + 30 * 86_400_000),
    cancelAtPeriodEnd: false,
  });
};

/** Creates a workspace via GraphQL and immediately upgrades it to Pro so tests
 * can invite multiple users and create multiple active events without hitting
 * Free-plan limits. */
export const createProGraphQLWorkspace = async (
  testApp: TestApp,
  auth: AuthHeaders,
  name?: string,
): Promise<string> => {
  const workspaceId = await createGraphQLWorkspace(testApp.app, auth, name);
  await markWorkspacePro(testApp, workspaceId);
  return workspaceId;
};
