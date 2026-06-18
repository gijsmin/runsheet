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
  /**
   * Full-precision UTC ISO-8601 timestamp (microseconds), e.g.
   * `2026-05-15T12:00:00.000123Z`. A string, NOT a `Date`: the postgres.js
   * driver truncates `timestamptz` to millisecond `Date`s, which silently
   * dropped rows that share a millisecond but differ in microseconds. Old
   * millisecond-only cursors remain valid `timestamptz` literals, so decoding
   * stays backward-tolerant.
   */
  createdAt: string;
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

/**
 * Raw, microsecond-precision UTC text for `created_at`, used to build a lossless
 * keyset cursor. Read as text (not via the driver's millisecond `Date` parse) so
 * the cursor preserves the full ordering of `timestamptz` (precision 6) values.
 */
export const activityCursorCreatedAtSql = sql<string>`to_char(${activityLog.createdAt} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`;

/**
 * Keyset condition resuming strictly after `(createdAt, id)` under
 * `ORDER BY created_at DESC, id DESC`. Compares against the raw `created_at`
 * column at full microsecond precision (the cursor carries a `timestamptz`
 * literal), so no row sharing a millisecond is dropped.
 */
export const buildActivityKeysetCondition = (
  cursor: WorkspaceActivityCursor,
): SQL =>
  or(
    sql`${activityLog.createdAt} < ${cursor.createdAt}::timestamptz`,
    and(
      sql`${activityLog.createdAt} = ${cursor.createdAt}::timestamptz`,
      lt(activityLog.id, cursor.id),
    ),
  ) as SQL;

/** Encodes the workspace activity keyset cursor as opaque URL-safe base64. */
export const encodeWorkspaceActivityCursor = (
  cursor: WorkspaceActivityCursor,
): string =>
  Buffer.from(
    JSON.stringify({ createdAt: cursor.createdAt, id: cursor.id }),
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
    if (typeof parsed.createdAt !== "string" || parsed.createdAt.length === 0)
      return null;
    if (typeof parsed.id !== "string" || parsed.id.length === 0) return null;
    // Validate the timestamp parses (tolerates old millisecond-only cursors)
    // without truncating: the original full-precision string is carried through.
    if (Number.isNaN(new Date(parsed.createdAt).getTime())) return null;
    return { createdAt: parsed.createdAt, id: parsed.id };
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
      condition: buildActivityKeysetCondition(args.cursor),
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
