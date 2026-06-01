import type { Repositories } from "@runsheet/database";
import type { LimitCheckResult } from "./can-create-active-event";
import { getWorkspaceLimitUsage } from "./limit-usage";

/** Checks whether an event may create or restore another active guestlist. */
export const canCreateGuestlist = async (
  repos: Repositories,
  eventId: string,
): Promise<LimitCheckResult> => {
  const event = await repos.events.findById(eventId);
  if (!event || event.deletedAt !== null) {
    return { ok: true };
  }

  const [usage, activeGuestlists] = await Promise.all([
    getWorkspaceLimitUsage(repos, event.workspaceId),
    repos.guestlists.countActiveForEvent(eventId),
  ]);
  const limit = usage.limits.guestlistsPerEvent;
  if (limit === null || activeGuestlists < limit) return { ok: true };
  return {
    ok: false,
    reason: "limit",
    resource: "guestlists_per_event",
    current: activeGuestlists,
    limit,
  };
};
