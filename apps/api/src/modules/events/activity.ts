import type { EventStatus, Repositories } from "@runsheet/database";
import type { ChangedFields } from "@/core/activity/changes";
import { recordActivity } from "@/core/activity/record";

type EventActivityArgs = {
  workspaceId: string;
  actorUserId: string;
  eventId: string;
  eventName: string;
};

/** Records an `event.created` activity row. */
export const recordEventCreated = async (
  repos: Repositories,
  args: EventActivityArgs,
): Promise<void> => recordEventActivity(repos, "event.created", args);

/** Records an `event.updated` activity row with per-field diffs. */
export const recordEventUpdated = async (
  repos: Repositories,
  args: EventActivityArgs & { changes: ChangedFields },
): Promise<void> =>
  recordEventActivity(repos, "event.updated", args, { ...args.changes });

/** Records an `event.activated` activity row for a draft→active transition. */
export const recordEventActivated = async (
  repos: Repositories,
  args: EventActivityArgs,
): Promise<void> => recordEventActivity(repos, "event.activated", args);

/** Records an `event.archived` activity row. */
export const recordEventArchived = async (
  repos: Repositories,
  args: EventActivityArgs,
): Promise<void> => recordEventActivity(repos, "event.archived", args);

/** Records an `event.restored` activity row. */
export const recordEventRestored = async (
  repos: Repositories,
  args: EventActivityArgs,
): Promise<void> => recordEventActivity(repos, "event.restored", args);

/** Records an `event.deleted` activity row capturing the prior status. */
export const recordEventDeleted = async (
  repos: Repositories,
  args: EventActivityArgs & { priorStatus: EventStatus },
): Promise<void> =>
  recordEventActivity(repos, "event.deleted", args, {
    prior_status: args.priorStatus,
  });

const recordEventActivity = (
  repos: Repositories,
  type:
    | "event.created"
    | "event.updated"
    | "event.activated"
    | "event.archived"
    | "event.restored"
    | "event.deleted",
  args: EventActivityArgs,
  metadata?: Record<string, unknown>,
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type,
    summary: args.eventName,
    targetType: "event",
    targetId: args.eventId,
    ...(metadata ? { metadata } : {}),
  });
