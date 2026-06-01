import type { Repositories } from "@runsheet/database";
import type { ChangedFields } from "@/core/activity/changes";
import { recordActivity } from "@/core/activity/record";

type EventDateActivityArgs = {
  workspaceId: string;
  actorUserId: string;
  eventId: string;
  eventDateId: string;
};

/** Records an `event.date_created` activity row. */
export const recordEventDateCreated = async (
  repos: Repositories,
  args: EventDateActivityArgs & {
    startsAt: Date;
    endsAt: Date;
    name: string | null;
    isShowDay: boolean;
  },
): Promise<void> =>
  recordEventDateActivity(repos, "event.date_created", args, args.name ?? "", {
    starts_at: args.startsAt.toISOString(),
    ends_at: args.endsAt.toISOString(),
    name: args.name,
    is_show_day: args.isShowDay,
  });

/** Records an `event.date_updated` activity row with per-field diffs. */
export const recordEventDateUpdated = async (
  repos: Repositories,
  args: EventDateActivityArgs & { changes: ChangedFields },
): Promise<void> =>
  recordEventDateActivity(repos, "event.date_updated", args, undefined, {
    ...args.changes,
  });

/** Records an `event.date_removed` activity row. */
export const recordEventDateRemoved = async (
  repos: Repositories,
  args: EventDateActivityArgs,
): Promise<void> => recordEventDateActivity(repos, "event.date_removed", args);

const recordEventDateActivity = (
  repos: Repositories,
  type: "event.date_created" | "event.date_updated" | "event.date_removed",
  args: EventDateActivityArgs,
  summary?: string,
  metadata?: Record<string, unknown>,
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type,
    ...(summary !== undefined ? { summary } : {}),
    targetType: "event_date",
    targetId: args.eventDateId,
    ...(metadata ? { metadata } : {}),
  });
