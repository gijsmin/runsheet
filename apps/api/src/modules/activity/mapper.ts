import type { ActivityLog } from "@runsheet/database";

export type ActivityLogEntryParent = {
  id: string;
  workspaceId: string;
  eventId: string | null;
  actorType: string;
  actorUserId: string | null;
  actorLabel: string | null;
  type: string;
  summary: string;
  targetType: string;
  targetId: string;
  metadata: Record<string, unknown>;
  createdAt: Date;
};

/** Maps an activity-log DB row to the GraphQL parent shape. */
export const toActivityLogEntryParent = (
  row: ActivityLog,
): ActivityLogEntryParent => ({
  id: row.id,
  workspaceId: row.workspaceId,
  eventId: row.eventId,
  actorType: row.actorType,
  actorUserId: row.actorUserId,
  actorLabel: row.actorLabel,
  type: row.type,
  summary: row.summary,
  targetType: row.targetType,
  targetId: row.targetId,
  metadata: row.metadata,
  createdAt: row.createdAt,
});
