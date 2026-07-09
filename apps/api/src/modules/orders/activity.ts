import type { Repositories } from "@runsheet/database";
import { recordUserActivity } from "@/core/activity/record";
import type { ActivityType } from "@/core/activity/types";

type OrderActivityArgs = {
  workspaceId: string;
  eventId: string;
  actorUserId: string;
  orderId: string;
  orderDisplayCode: string;
  type: Extract<ActivityType, `order.${string}`>;
  /**
   * Denylist-safe deltas only (`{ field: { from, to } }`, allocation
   * `{ added, removed, changed }` lists, `{ review_note: { changed: true } }`).
   * Never key material, portal URLs, or note free text.
   */
  metadata?: Record<string, unknown>;
};

/** Records one internal-actor order activity row inside the caller's transaction. */
export const recordOrderActivity = (
  repos: Repositories,
  args: OrderActivityArgs,
): Promise<void> =>
  recordUserActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorUserId: args.actorUserId,
    type: args.type,
    summary: args.orderDisplayCode,
    targetType: "order",
    targetId: args.orderId,
    metadata: args.metadata,
  });
