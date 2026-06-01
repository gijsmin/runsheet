import type { Repositories } from "@runsheet/database";
import type { ChangedFields } from "@/core/activity/changes";
import { recordActivity } from "@/core/activity/record";

/** Records an `event.date_created` activity row. */
export const recordEventDateCreated = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    actorUserId: string;
    eventId: string;
    eventDateId: string;
    startsAt: Date;
    endsAt: Date;
    name: string | null;
    isShowDay: boolean;
  },
): Promise<void> => {
  await recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "event.date_created",
    summary: args.name ?? "",
    targetType: "event_date",
    targetId: args.eventDateId,
    metadata: {
      starts_at: args.startsAt.toISOString(),
      ends_at: args.endsAt.toISOString(),
      name: args.name,
      is_show_day: args.isShowDay,
    },
  });
};

/** Records an `event.date_updated` activity row with per-field diffs. */
export const recordEventDateUpdated = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    actorUserId: string;
    eventId: string;
    eventDateId: string;
    changes: ChangedFields;
  },
): Promise<void> => {
  await recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "event.date_updated",
    targetType: "event_date",
    targetId: args.eventDateId,
    metadata: { ...args.changes },
  });
};

/** Records an `event.date_removed` activity row. */
export const recordEventDateRemoved = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    actorUserId: string;
    eventId: string;
    eventDateId: string;
  },
): Promise<void> => {
  await recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "event.date_removed",
    targetType: "event_date",
    targetId: args.eventDateId,
  });
};
