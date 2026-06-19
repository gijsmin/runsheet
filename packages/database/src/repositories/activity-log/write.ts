import { and, count, eq, notInArray } from "drizzle-orm";
import { throwRepoInvariant } from "../../errors";
import {
  type ActivityLog,
  activityLog,
  type NewActivityLog,
} from "../../schema/activity-log";
import type { DbClient } from "../../types";

export type InsertActivityInput = Pick<
  NewActivityLog,
  "workspaceId" | "actorType" | "type" | "summary" | "targetType" | "targetId"
> &
  Partial<
    Pick<
      NewActivityLog,
      "eventId" | "actorUserId" | "actorLabel" | "metadata" | "createdAt"
    >
  >;

export const createActivityLogWriteRepository = (db: DbClient) => ({
  /** Appends a single activity log row; metadata defaults to `{}`. Caller is responsible for redaction. */
  insert: (input: InsertActivityInput): Promise<ActivityLog> =>
    db
      .insert(activityLog)
      .values({
        workspaceId: input.workspaceId,
        eventId: input.eventId ?? null,
        actorType: input.actorType,
        actorUserId: input.actorUserId ?? null,
        actorLabel: input.actorLabel ?? null,
        type: input.type,
        summary: input.summary,
        targetType: input.targetType,
        targetId: input.targetId,
        metadata: input.metadata ?? {},
        // Seeding backdates the feed; omitted in normal use -> DB default (now()).
        ...(input.createdAt ? { createdAt: input.createdAt } : {}),
      })
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "activityLog",
            "insert",
            "insert returned no rows",
          );
        }
        return row;
      }),

  /**
   * Counts activity rows for a single target within its workspace/event,
   * excluding the given activity types.
   */
  countByTargetExcludingTypes: (args: {
    workspaceId: string;
    eventId: string;
    targetType: string;
    targetId: string;
    excludeTypes: readonly string[];
  }): Promise<number> => {
    const filters = [
      eq(activityLog.workspaceId, args.workspaceId),
      eq(activityLog.eventId, args.eventId),
      eq(activityLog.targetType, args.targetType),
      eq(activityLog.targetId, args.targetId),
    ];
    if (args.excludeTypes.length > 0) {
      filters.push(notInArray(activityLog.type, [...args.excludeTypes]));
    }
    return db
      .select({ value: count() })
      .from(activityLog)
      .where(and(...filters))
      .then(([row]) => Number(row?.value ?? 0));
  },
});
