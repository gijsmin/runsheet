import type { BillingStripeClient } from "@runsheet/billing/stripe-client";
import type {
  Repositories,
  TransactionRunner,
  Workspace,
} from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";
import { buildBillingIdempotencyKey } from "./idempotency";

/**
 * Returns the Stripe customer id for a workspace, creating it on first use.
 *
 * Two-phase pattern (avoids holding a DB row lock across a Stripe network
 * call):
 *   1. Short tx — lock the `workspace_billing` row; if a customer id is
 *      already persisted (or a paid subscription exists, which is invalid for
 *      `startWorkspaceCheckout`), short-circuit. Release the lock.
 *   2. Stripe `customers.create` call with a workspace-scoped idempotency
 *      key. Replays of the same workspaceId reuse the same Stripe customer.
 *   3. Short tx — re-lock the row; if a customer id was persisted by a
 *      parallel request, return that one; otherwise persist the new id.
 */
export const getOrCreateStripeCustomer = async (args: {
  db: TransactionRunner;
  billingStripe: BillingStripeClient;
  workspace: Pick<Workspace, "id" | "slug">;
}): Promise<string> => {
  const initial = await args.db.transaction(async ({ repos }) => {
    const billing = await repos.workspaceBilling.findByWorkspaceIdForUpdate(
      args.workspace.id,
    );
    if (!billing) {
      throw new ApiError(
        "INTERNAL_SERVER_ERROR",
        "Workspace billing row is missing",
      );
    }
    if (billing.stripeSubscriptionId) {
      throw new ApiError(
        "BILLING_SUBSCRIPTION_ALREADY_EXISTS",
        "A paid subscription already exists for this workspace",
      );
    }
    if (billing.stripeCustomerId) {
      return { existing: billing.stripeCustomerId, ownerEmail: null };
    }
    const ownerEmail = await resolveCurrentOwnerEmail(repos, args.workspace.id);
    return { existing: null, ownerEmail };
  });

  if (initial.existing) return initial.existing;
  if (!initial.ownerEmail) {
    throw new ApiError(
      "INTERNAL_SERVER_ERROR",
      "Workspace Owner email could not be resolved",
    );
  }

  const customer = await args.billingStripe.createCustomer(
    {
      email: initial.ownerEmail,
      metadata: {
        workspaceId: args.workspace.id,
        workspaceSlug: args.workspace.slug,
      },
    },
    {
      idempotencyKey: buildBillingIdempotencyKey(
        "create-customer",
        args.workspace.id,
      ),
    },
  );

  return args.db.transaction(async ({ repos }) => {
    const fresh = await repos.workspaceBilling.findByWorkspaceIdForUpdate(
      args.workspace.id,
    );
    if (!fresh) {
      throw new ApiError(
        "INTERNAL_SERVER_ERROR",
        "Workspace billing row is missing",
      );
    }
    if (fresh.stripeCustomerId) return fresh.stripeCustomerId;
    const updated = await repos.workspaceBilling.setStripeCustomerId({
      workspaceId: args.workspace.id,
      stripeCustomerId: customer.id,
    });
    return updated.stripeCustomerId ?? customer.id;
  });
};

const resolveCurrentOwnerEmail = async (
  repos: Repositories,
  workspaceId: string,
): Promise<string> => {
  const ownerRole = await repos.roles.findByScopeAndKey({
    scope: "workspace",
    key: "owner",
  });
  if (!ownerRole) {
    throw new ApiError(
      "INTERNAL_SERVER_ERROR",
      "Workspace Owner role could not be resolved",
    );
  }

  const memberships = await repos.workspaceMemberships.listForWorkspace({
    workspaceId,
    statuses: ["active"],
  });
  const owner = memberships.find(
    (membership) => membership.roleId === ownerRole.id,
  );
  if (!owner) {
    throw new ApiError(
      "INTERNAL_SERVER_ERROR",
      "Workspace Owner membership could not be resolved",
    );
  }

  const user = await repos.users.findById(owner.userId);
  if (!user) {
    throw new ApiError(
      "INTERNAL_SERVER_ERROR",
      "Workspace Owner user could not be resolved",
    );
  }
  return user.email;
};
