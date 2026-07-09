import type { Repositories } from "@runsheet/database";
import type { LimitCheckResult } from "./can-create-active-event";
import { getWorkspaceLimitUsage } from "./limit-usage";

/**
 * Checks whether an event may create another partner order (spec 0032 D9:
 * non-deleted orders count, drafts included; soft-deleting a draft frees the
 * slot).
 */
export const canCreatePartnerOrder = async (
  repos: Repositories,
  eventId: string,
): Promise<LimitCheckResult> => {
  const event = await repos.events.findById(eventId);
  if (!event || event.deletedAt !== null) {
    return { ok: true };
  }

  const [usage, orders] = await Promise.all([
    getWorkspaceLimitUsage(repos, event.workspaceId),
    repos.orders.countForEvent(eventId),
  ]);
  const limit = usage.limits.partnerOrdersPerEvent;
  if (limit === null || orders < limit) return { ok: true };
  return {
    ok: false,
    reason: "limit",
    resource: "partner_orders_per_event",
    current: orders,
    limit,
  };
};
