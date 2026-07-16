import { and, count, eq, inArray, isNull, or } from "drizzle-orm";
import type { WorkspaceMembership } from "../../schema";
import { roles, workspaceMemberships, workspaces } from "../../schema";
import type { DbClient } from "../../types";

/** Builds user-facing workspace membership list and usage-count repository methods. */
export const createWorkspaceMembershipUserListRepository = (db: DbClient) => ({
  /** Counts every active workspace membership for billing usage display. */
  countActiveForBillingUsage: (workspaceId: string): Promise<number> =>
    db
      .select({ value: count() })
      .from(workspaceMemberships)
      .where(
        and(
          eq(workspaceMemberships.workspaceId, workspaceId),
          eq(workspaceMemberships.status, "active"),
        ),
      )
      .then(([row]) => Number(row?.value ?? 0)),

  /**
   * Lists the user's memberships for active workspaces plus deactivated
   * workspaces where the user remains Owner. Active only by default;
   * `includeRemoved` adds removed memberships (the mobile workspace list's
   * "Access removed" rows).
   */
  listForUser: (args: {
    userId: string;
    includeRemoved?: boolean;
  }): Promise<WorkspaceMembership[]> =>
    db
      .select({
        id: workspaceMemberships.id,
        workspaceId: workspaceMemberships.workspaceId,
        userId: workspaceMemberships.userId,
        roleId: workspaceMemberships.roleId,
        status: workspaceMemberships.status,
        title: workspaceMemberships.title,
        invitedBy: workspaceMemberships.invitedBy,
        joinedAt: workspaceMemberships.joinedAt,
        removedAt: workspaceMemberships.removedAt,
        createdAt: workspaceMemberships.createdAt,
        updatedAt: workspaceMemberships.updatedAt,
      })
      .from(workspaceMemberships)
      .innerJoin(roles, eq(roles.id, workspaceMemberships.roleId))
      .innerJoin(
        workspaces,
        eq(workspaces.id, workspaceMemberships.workspaceId),
      )
      .where(
        and(
          eq(workspaceMemberships.userId, args.userId),
          args.includeRemoved
            ? inArray(workspaceMemberships.status, ["active", "removed"])
            : eq(workspaceMemberships.status, "active"),
          or(
            isNull(workspaces.deactivatedAt),
            and(
              eq(roles.scope, "workspace"),
              eq(roles.isSystem, true),
              eq(roles.key, "owner"),
            ),
          ),
        ),
      ),

  /** Returns true when the user has at least one active workspace membership. */
  existsActiveByUser: async (args: { userId: string }): Promise<boolean> => {
    const [row] = await db
      .select({ id: workspaceMemberships.id })
      .from(workspaceMemberships)
      .where(
        and(
          eq(workspaceMemberships.userId, args.userId),
          eq(workspaceMemberships.status, "active"),
        ),
      )
      .limit(1);
    return row !== undefined;
  },
});
