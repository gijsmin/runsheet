import type { Repositories } from "@runsheet/database";
import { recordActivity } from "@/core/activity/record";
import type { ItemUpdateActivityMetadata } from "./helpers/update-metadata";

type ItemActivityBase = {
  workspaceId: string;
  eventId: string;
  actorUserId: string;
};

export const recordItemCreated = (
  repos: Repositories,
  args: ItemActivityBase & { itemId: string; itemName: string },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "item.created",
    summary: args.itemName,
    targetType: "item",
    targetId: args.itemId,
  });

export const recordItemUpdated = (
  repos: Repositories,
  args: ItemActivityBase & {
    itemId: string;
    itemName: string;
    metadata: ItemUpdateActivityMetadata;
  },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "item.updated",
    summary: args.itemName,
    targetType: "item",
    targetId: args.itemId,
    metadata: args.metadata,
  });

export const recordItemArchived = (
  repos: Repositories,
  args: ItemActivityBase & { itemId: string; itemName: string },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "item.archived",
    summary: args.itemName,
    targetType: "item",
    targetId: args.itemId,
  });

export const recordItemRestored = (
  repos: Repositories,
  args: ItemActivityBase & { itemId: string; itemName: string },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "item.restored",
    summary: args.itemName,
    targetType: "item",
    targetId: args.itemId,
  });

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
