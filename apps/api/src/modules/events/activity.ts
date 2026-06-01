import type { EventStatus, Repositories } from "@runsheet/database";
import type { ChangedFields } from "@/core/activity/changes";
import { recordActivity } from "@/core/activity/record";

/** Records an `event.created` activity row. */
export const recordEventCreated = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    actorUserId: string;
    eventId: string;
    eventName: string;
  },
): Promise<void> => {
  await recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "event.created",
    summary: args.eventName,
    targetType: "event",
    targetId: args.eventId,
  });
};

/** Records an `event.updated` activity row with per-field diffs. */
export const recordEventUpdated = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    actorUserId: string;
    eventId: string;
    eventName: string;
    changes: ChangedFields;
  },
): Promise<void> => {
  await recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "event.updated",
    summary: args.eventName,
    targetType: "event",
    targetId: args.eventId,
    metadata: { ...args.changes },
  });
};

/** Records an `event.activated` activity row for a draft→active transition. */
export const recordEventActivated = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    actorUserId: string;
    eventId: string;
    eventName: string;
  },
): Promise<void> => {
  await recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "event.activated",
    summary: args.eventName,
    targetType: "event",
    targetId: args.eventId,
  });
};

/** Records an `event.archived` activity row. */
export const recordEventArchived = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    actorUserId: string;
    eventId: string;
    eventName: string;
  },
): Promise<void> => {
  await recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "event.archived",
    summary: args.eventName,
    targetType: "event",
    targetId: args.eventId,
  });
};

/** Records an `event.restored` activity row. */
export const recordEventRestored = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    actorUserId: string;
    eventId: string;
    eventName: string;
  },
): Promise<void> => {
  await recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "event.restored",
    summary: args.eventName,
    targetType: "event",
    targetId: args.eventId,
  });
};

/** Records an `event.deleted` activity row capturing the prior status. */
export const recordEventDeleted = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    actorUserId: string;
    eventId: string;
    eventName: string;
    priorStatus: EventStatus;
  },
): Promise<void> => {
  await recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "event.deleted",
    summary: args.eventName,
    targetType: "event",
    targetId: args.eventId,
    metadata: { prior_status: args.priorStatus },
  });
};
