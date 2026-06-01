import { and, asc, count, eq, inArray, or } from "drizzle-orm";
import { throwRepoInvariant } from "../errors";
import {
  type EventMembership,
  eventMemberships,
  type NewEventMembership,
} from "../schema/event-memberships";
import type { DbClient } from "../types";
import {
  roleAssignmentKey,
  type WorkspaceRoleAssignmentKey,
} from "./workspace-memberships.repo";

export type CreateEventMembershipInput = Pick<
  NewEventMembership,
  "workspaceId" | "eventId" | "workspaceMembershipId" | "roleId"
> &
  Partial<Pick<NewEventMembership, "createdBy">>;

export type EventMembershipsRepository = ReturnType<
  typeof createEventMembershipsRepository
>;

export type EventMembershipConnectionPage = {
  rows: EventMembership[];
  totalCount: number;
  hasNextPage: boolean;
  endCursor: string | null;
  cursors: string[];
};

/** Repository factory for the `event_memberships` table. */
export const createEventMembershipsRepository = (db: DbClient) => ({
  /** Inserts an event membership row; the DB enforces uniqueness on `(workspaceMembershipId, eventId, roleId)`. */
  create: (input: CreateEventMembershipInput): Promise<EventMembership> =>
    db
      .insert(eventMemberships)
      .values(input)
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "eventMemberships",
            "create",
            "insert returned no rows",
          );
        }
        return row;
      }),

  /** Hard-deletes a single event membership row by id. */
  remove: async (id: string): Promise<void> => {
    await db.delete(eventMemberships).where(eq(eventMemberships.id, id));
  },

  /** Finds an event membership by id; returns null when missing. */
  findById: (id: string): Promise<EventMembership | null> =>
    db
      .select()
      .from(eventMemberships)
      .where(eq(eventMemberships.id, id))
      .limit(1)
      .then(([row]) => row ?? null),

  /** Lists event memberships inside a workspace matching the given filter; returns empty when no event/member filter is provided. */
  listByFilter: (options: {
    workspaceId: string;
    eventId?: string;
    workspaceMembershipId?: string;
  }): Promise<EventMembership[]> => {
    const filters = [eq(eventMemberships.workspaceId, options.workspaceId)];
    if (options.eventId) {
      filters.push(eq(eventMemberships.eventId, options.eventId));
    }
    if (options.workspaceMembershipId) {
      filters.push(
        eq(
          eventMemberships.workspaceMembershipId,
          options.workspaceMembershipId,
        ),
      );
    }
    if (!options.eventId && !options.workspaceMembershipId) {
      return Promise.resolve([]);
    }
    return db
      .select()
      .from(eventMemberships)
      .where(and(...filters));
  },

  /** Lists event memberships for multiple workspace memberships, ordered by `(createdAt, id)`. */
  listByWorkspaceMembershipIds: (args: {
    workspaceMembershipIds: readonly string[];
  }): Promise<EventMembership[]> => {
    if (args.workspaceMembershipIds.length === 0) return Promise.resolve([]);
    return db
      .select()
      .from(eventMemberships)
      .where(
        inArray(eventMemberships.workspaceMembershipId, [
          ...args.workspaceMembershipIds,
        ]),
      )
      .orderBy(asc(eventMemberships.createdAt), asc(eventMemberships.id));
  },

  /** Counts event memberships for multiple workspace memberships. Missing ids are returned with zero. */
  countByWorkspaceMembershipIds: async (args: {
    workspaceMembershipIds: readonly string[];
  }): Promise<Map<string, number>> => {
    const counts = new Map(args.workspaceMembershipIds.map((id) => [id, 0]));
    if (args.workspaceMembershipIds.length === 0) return counts;

    const rows = await db
      .select({
        workspaceMembershipId: eventMemberships.workspaceMembershipId,
        value: count(),
      })
      .from(eventMemberships)
      .where(
        inArray(eventMemberships.workspaceMembershipId, [
          ...args.workspaceMembershipIds,
        ]),
      )
      .groupBy(eventMemberships.workspaceMembershipId);

    for (const row of rows) {
      counts.set(row.workspaceMembershipId, Number(row.value));
    }
    return counts;
  },

  /** Returns true if any event-membership row references this role. */
  existsByRole: (roleId: string): Promise<boolean> =>
    db
      .select({ id: eventMemberships.id })
      .from(eventMemberships)
      .where(eq(eventMemberships.roleId, roleId))
      .limit(1)
      .then((rows) => rows.length > 0),

  /** Counts event memberships for a batch of workspace/role pairs. */
  countByWorkspaceAndRoleKeys: async (args: {
    keys: readonly WorkspaceRoleAssignmentKey[];
  }): Promise<Map<string, number>> => {
    const counts = new Map(args.keys.map((key) => [roleAssignmentKey(key), 0]));
    if (args.keys.length === 0) return counts;
    const filters = args.keys.map((key) =>
      and(
        eq(eventMemberships.workspaceId, key.workspaceId),
        eq(eventMemberships.roleId, key.roleId),
      ),
    );

    const rows = await db
      .select({
        workspaceId: eventMemberships.workspaceId,
        roleId: eventMemberships.roleId,
        value: count(),
      })
      .from(eventMemberships)
      .where(or(...filters))
      .groupBy(eventMemberships.workspaceId, eventMemberships.roleId);

    for (const row of rows) {
      counts.set(roleAssignmentKey(row), Number(row.value));
    }
    return counts;
  },

  /** Lists event memberships assigned to a role using cursor paging. */
  listByWorkspaceAndRole: async (args: {
    workspaceId: string;
    roleId: string;
    first: number;
    after: string | null;
  }): Promise<EventMembershipConnectionPage> => {
    const first = normalizeConnectionFirst(args.first);
    const offset = decodeOffsetCursor(args.after);
    const filters = and(
      eq(eventMemberships.workspaceId, args.workspaceId),
      eq(eventMemberships.roleId, args.roleId),
    );
    const [countRow] = await db
      .select({ value: count() })
      .from(eventMemberships)
      .where(filters);
    const totalCount = Number(countRow?.value ?? 0);
    const rows = await db
      .select()
      .from(eventMemberships)
      .where(filters)
      .orderBy(asc(eventMemberships.createdAt), asc(eventMemberships.id))
      .limit(first + 1)
      .offset(offset);

    const pageRows = rows.slice(0, first);
    const cursors = pageRows.map((_, index) =>
      encodeOffsetCursor(offset + index + 1),
    );

    return {
      rows: pageRows,
      totalCount,
      hasNextPage: rows.length > first,
      endCursor: cursors.at(-1) ?? null,
      cursors,
    };
  },

  /** Checks whether an event membership already exists for a `(membership, event, role)` triple. */
  existsByMembershipEventRole: (params: {
    workspaceMembershipId: string;
    eventId: string;
    roleId: string;
  }): Promise<boolean> =>
    db
      .select({ id: eventMemberships.id })
      .from(eventMemberships)
      .where(
        and(
          eq(
            eventMemberships.workspaceMembershipId,
            params.workspaceMembershipId,
          ),
          eq(eventMemberships.eventId, params.eventId),
          eq(eventMemberships.roleId, params.roleId),
        ),
      )
      .limit(1)
      .then((rows) => rows.length > 0),

  /** Deletes all event memberships belonging to a workspace membership and returns the count removed. */
  removeAllForMembership: (workspaceMembershipId: string): Promise<number> =>
    db
      .delete(eventMemberships)
      .where(eq(eventMemberships.workspaceMembershipId, workspaceMembershipId))
      .returning({ id: eventMemberships.id })
      .then((rows) => rows.length),
});

const normalizeConnectionFirst = (first: number): number =>
  Math.min(Math.max(first, 1), 100);

const encodeOffsetCursor = (offset: number): string =>
  Buffer.from(JSON.stringify({ o: offset }), "utf8").toString("base64url");

const decodeOffsetCursor = (cursor: string | null): number => {
  if (!cursor) return 0;
  try {
    const decoded = JSON.parse(
      Buffer.from(cursor, "base64url").toString("utf8"),
    ) as { o?: unknown };
    return typeof decoded.o === "number" &&
      Number.isFinite(decoded.o) &&
      decoded.o >= 0
      ? Math.floor(decoded.o)
      : 0;
  } catch {
    return 0;
  }
};
