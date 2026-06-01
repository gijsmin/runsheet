import { and, count, eq, inArray, or, sql } from "drizzle-orm";
import type { WorkspaceMembership } from "../../schema";
import { eventMemberships, roles, workspaceMemberships } from "../../schema";
import type { DbClient } from "../../types";
import type { WorkspaceMembershipEventAccessRow } from "./types";

/** Builds workspace membership batch lookup repository methods. */
export const createWorkspaceMembershipBatchRepository = (db: DbClient) => ({
  /** Finds active memberships for a batch of `(userId, workspaceId)` pairs. */
  findActiveByUserAndWorkspacePairs: (args: {
    pairs: readonly { userId: string; workspaceId: string }[];
  }): Promise<WorkspaceMembership[]> => {
    if (args.pairs.length === 0) return Promise.resolve([]);
    const pairFilters = args.pairs.map((pair) =>
      and(
        eq(workspaceMemberships.userId, pair.userId),
        eq(workspaceMemberships.workspaceId, pair.workspaceId),
      ),
    );
    return db
      .select()
      .from(workspaceMemberships)
      .where(
        and(eq(workspaceMemberships.status, "active"), or(...pairFilters)),
      );
  },

  /** Finds active memberships by id; returns matching rows in no particular order. */
  findByIdsActive: (args: {
    ids: readonly string[];
  }): Promise<WorkspaceMembership[]> => {
    if (args.ids.length === 0) return Promise.resolve([]);
    return db
      .select()
      .from(workspaceMemberships)
      .where(
        and(
          inArray(workspaceMemberships.id, [...args.ids]),
          eq(workspaceMemberships.status, "active"),
        ),
      );
  },

  /** Finds memberships by id regardless of status; returns matching rows in no particular order. */
  findByIds: (args: {
    ids: readonly string[];
  }): Promise<WorkspaceMembership[]> => {
    if (args.ids.length === 0) return Promise.resolve([]);
    return db
      .select()
      .from(workspaceMemberships)
      .where(inArray(workspaceMemberships.id, [...args.ids]));
  },

  /** Returns batched role permissions and specific-event counts for active workspace memberships. */
  listEventAccessRowsByIds: async (args: {
    ids: readonly string[];
  }): Promise<WorkspaceMembershipEventAccessRow[]> => {
    if (args.ids.length === 0) return [];

    const rows = await db
      .select({
        workspaceMembershipId: workspaceMemberships.id,
        permissions: roles.permissions,
        specificEventCount: count(eventMemberships.id),
      })
      .from(workspaceMemberships)
      .innerJoin(roles, eq(roles.id, workspaceMemberships.roleId))
      .leftJoin(
        eventMemberships,
        and(
          eq(eventMemberships.workspaceMembershipId, workspaceMemberships.id),
          eq(eventMemberships.workspaceId, workspaceMemberships.workspaceId),
        ),
      )
      .where(
        and(
          inArray(workspaceMemberships.id, [...args.ids]),
          eq(workspaceMemberships.status, "active"),
          sql`${roles.deletedAt} IS NULL`,
        ),
      )
      .groupBy(workspaceMemberships.id, roles.permissions);

    return rows.map((row) => ({
      workspaceMembershipId: row.workspaceMembershipId,
      permissions: row.permissions ?? [],
      specificEventCount: Number(row.specificEventCount),
    }));
  },
});
