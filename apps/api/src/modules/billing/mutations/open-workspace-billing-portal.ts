import type { MutationResolvers } from "@generated/resolvers";
import { logger } from "@runsheet/observability";
import { env } from "@/app/config";
import { ApiError } from "@/core/errors/api-error";
import { assertWorkspaceActive } from "@/modules/workspaces/helpers/assertions";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { safeStripeFailureReason } from "../helpers/coerce";
import { buildBillingSettingsUrl } from "../helpers/dashboard-urls";
import { buildBillingIdempotencyKey } from "../helpers/idempotency";

// Portal sessions are short-lived; bucket the idempotency key into 5-minute
// windows so a user clicking the button twice in quick succession gets the
// same session URL instead of two short-lived ones.
const PORTAL_KEY_BUCKET_MS = 5 * 60 * 1000;

export const openWorkspaceBillingPortalResolver: NonNullable<
  MutationResolvers["openWorkspaceBillingPortal"]
> = async (_parent, { workspaceId }, ctx) => {
  await requireWorkspacePermission(
    ctx,
    workspaceId,
    "workspace.billing.open_portal",
  );

  const workspace = await ctx.loaders.workspaceById.load(workspaceId);
  assertWorkspaceActive(workspace);

  const billing =
    await ctx.repos.workspaceBilling.findByWorkspaceId(workspaceId);
  if (!billing) {
    throw new ApiError(
      "INTERNAL_SERVER_ERROR",
      "Workspace billing row is missing",
    );
  }
  if (!billing.stripeCustomerId) {
    throw new ApiError(
      "BILLING_NO_CUSTOMER",
      "Subscribe before opening the billing portal",
    );
  }

  try {
    const dashboardOrigin = env.dashboardOrigins[0] ?? "http://localhost:3300";
    const bucket = Math.floor(Date.now() / PORTAL_KEY_BUCKET_MS);
    const session = await ctx.billingStripe.createPortalSession(
      {
        customerId: billing.stripeCustomerId,
        returnUrl: buildBillingSettingsUrl(dashboardOrigin, workspace.slug),
      },
      {
        idempotencyKey: buildBillingIdempotencyKey(
          "portal",
          workspaceId,
          billing.stripeCustomerId,
          String(bucket),
        ),
      },
    );
    return { portalUrl: session.url };
  } catch (err) {
    logger.warn({
      workspace_id: workspaceId,
      reason: safeStripeFailureReason(err),
      msg: "billing.portal_session_failed",
    });
    throw new ApiError(
      "BILLING_STRIPE_PORTAL_FAILED",
      "Billing portal could not be opened",
    );
  }
};
