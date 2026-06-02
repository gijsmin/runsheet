import {
  and,
  eq,
  gte,
  inArray,
  isNull,
  lt,
  or,
  type SQL,
  sql,
} from "drizzle-orm";
import { activityLog } from "../../schema/activity-log";

export type WorkspaceActivityCursor = {
  createdAt: Date;
  id: string;
};

export type WorkspaceActivityFeedFilter = {
  actorUserIds?: readonly string[] | undefined;
  types?: readonly string[] | undefined;
  since?: Date | undefined;
  until?: Date | undefined;
};

type WorkspaceFeedWhereClause =
  | "workspace_id"
  | "workspace_or_no_event_access"
  | "workspace_or_accessible_events"
  | "actor_user_id_empty"
  | "actor_user_id_in"
  | "type_empty"
  | "type_in"
  | "created_at_since"
  | "created_at_until"
  | "created_at_id_cursor";

type WorkspaceFeedWhereArgs = {
  workspaceId: string;
  filter: WorkspaceActivityFeedFilter;
  cursor: WorkspaceActivityCursor | null;
  accessibleEventIds: readonly string[];
  includeAllWorkspaceEvents: boolean;
};

type WorkspaceFeedWhereClauseEntry = {
  key: WorkspaceFeedWhereClause;
  condition: SQL;
};

type SerializedWorkspaceActivityCursor = {
  createdAt?: unknown;
  id?: unknown;
};

/** Encodes the workspace activity keyset cursor as opaque URL-safe base64. */
export const encodeWorkspaceActivityCursor = (
  cursor: WorkspaceActivityCursor,
): string =>
  Buffer.from(
    JSON.stringify({
      createdAt: cursor.createdAt.toISOString(),
      id: cursor.id,
    }),
    "utf8",
  ).toString("base64url");

/** Decodes and validates a workspace activity keyset cursor. */
export const decodeWorkspaceActivityCursor = (
  cursor: string,
): WorkspaceActivityCursor | null => {
  try {
    const parsed = JSON.parse(
      Buffer.from(cursor, "base64url").toString("utf8"),
    ) as SerializedWorkspaceActivityCursor;
    if (typeof parsed.createdAt !== "string") return null;
    if (typeof parsed.id !== "string" || parsed.id.length === 0) return null;
    const createdAt = new Date(parsed.createdAt);
    if (Number.isNaN(createdAt.getTime())) return null;
    return { createdAt, id: parsed.id };
  } catch {
    return null;
  }
};

/** Builds the deterministic WHERE condition for workspace activity feed reads. */
export const buildWorkspaceFeedWhereCondition = (
  args: WorkspaceFeedWhereArgs,
): SQL => {
  const condition = and(
    ...buildWorkspaceFeedWhereClauses(args).map((c) => c.condition),
  );
  return condition ?? sql`TRUE`;
};

/** Returns clause labels for focused tests of workspace activity feed query composition. */
export const describeWorkspaceFeedWhereClauses = (
  args: Omit<WorkspaceFeedWhereArgs, "workspaceId">,
): WorkspaceFeedWhereClause[] =>
  buildWorkspaceFeedWhereClauses({
    workspaceId: "ad5f8e2c-7b19-4ecb-9f2e-2d7c41b8a6f3",
    ...args,
  }).map((clause) => clause.key);

const buildWorkspaceFeedWhereClauses = (
  args: WorkspaceFeedWhereArgs,
): WorkspaceFeedWhereClauseEntry[] => {
  const clauses: WorkspaceFeedWhereClauseEntry[] = [
    {
      key: "workspace_id",
      condition: eq(activityLog.workspaceId, args.workspaceId),
    },
  ];

  if (!args.includeAllWorkspaceEvents) {
    clauses.push(buildEventVisibilityClause(args.accessibleEventIds));
  }

  if (args.filter.actorUserIds !== undefined) {
    clauses.push(
      args.filter.actorUserIds.length === 0
        ? { key: "actor_user_id_empty", condition: sql`FALSE` }
        : {
            key: "actor_user_id_in",
            condition: inArray(activityLog.actorUserId, [
              ...args.filter.actorUserIds,
            ]),
          },
    );
  }

  if (args.filter.types !== undefined) {
    clauses.push(
      args.filter.types.length === 0
        ? { key: "type_empty", condition: sql`FALSE` }
        : {
            key: "type_in",
            condition: inArray(activityLog.type, [...args.filter.types]),
          },
    );
  }

  if (args.filter.since) {
    clauses.push({
      key: "created_at_since",
      condition: gte(activityLog.createdAt, args.filter.since),
    });
  }

  if (args.filter.until) {
    clauses.push({
      key: "created_at_until",
      condition: lt(activityLog.createdAt, args.filter.until),
    });
  }

  if (args.cursor) {
    clauses.push({
      key: "created_at_id_cursor",
      condition: or(
        lt(activityLog.createdAt, args.cursor.createdAt),
        and(
          eq(activityLog.createdAt, args.cursor.createdAt),
          lt(activityLog.id, args.cursor.id),
        ),
      ) as SQL,
    });
  }

  return clauses;
};

const buildEventVisibilityClause = (
  accessibleEventIds: readonly string[],
): WorkspaceFeedWhereClauseEntry => {
  if (accessibleEventIds.length === 0) {
    return {
      key: "workspace_or_no_event_access",
      condition: isNull(activityLog.eventId),
    };
  }

  return {
    key: "workspace_or_accessible_events",
    condition: or(
      isNull(activityLog.eventId),
      inArray(activityLog.eventId, [...accessibleEventIds]),
    ) as SQL,
  };
};
