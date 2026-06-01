import type { Repositories } from "@runsheet/database";
import { recordActivity } from "@/core/activity/record";
import type { ItemUpdateActivityMetadata } from "./helpers/update-metadata";

type ItemActivityBase = {
  workspaceId: string;
  eventId: string;
  actorUserId: string;
};

type ItemActivityArgs = ItemActivityBase & {
  itemId: string;
  itemName: string;
  type: "item.created" | "item.updated" | "item.archived" | "item.restored";
  metadata?: Record<string, unknown>;
};

export const recordItemCreated = (
  repos: Repositories,
  args: ItemActivityBase & { itemId: string; itemName: string },
): Promise<void> =>
  recordItemActivity(repos, { ...args, type: "item.created" });

export const recordItemUpdated = (
  repos: Repositories,
  args: ItemActivityBase & {
    itemId: string;
    itemName: string;
    metadata: ItemUpdateActivityMetadata;
  },
): Promise<void> =>
  recordItemActivity(repos, { ...args, type: "item.updated" });

export const recordItemArchived = (
  repos: Repositories,
  args: ItemActivityBase & { itemId: string; itemName: string },
): Promise<void> =>
  recordItemActivity(repos, { ...args, type: "item.archived" });

export const recordItemRestored = (
  repos: Repositories,
  args: ItemActivityBase & { itemId: string; itemName: string },
): Promise<void> =>
  recordItemActivity(repos, { ...args, type: "item.restored" });

export const recordItemsReordered = (
  repos: Repositories,
  args: ItemActivityBase & { orderedIds: readonly string[] },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "item.reordered",
    summary: "Items reordered",
    targetType: "event",
    targetId: args.eventId,
    metadata: { ordered_ids: [...args.orderedIds] },
  });

const recordItemActivity = (
  repos: Repositories,
  args: ItemActivityArgs,
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: args.type,
    summary: args.itemName,
    targetType: "item",
    targetId: args.itemId,
    ...(args.metadata ? { metadata: args.metadata } : {}),
  });
