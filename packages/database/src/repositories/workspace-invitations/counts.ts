import { and, count, eq, gt, isNull, or } from "drizzle-orm";
import { workspaceInvitations } from "../../schema/workspace-invitations";
import type { DbClient } from "../../types";
import {
  roleAssignmentKey,
  type WorkspaceRoleAssignmentKey,
} from "../workspace-memberships.repo";

export const createWorkspaceInvitationCountRepository = (db: DbClient) => ({
  /** Counts active (not accepted, not revoked, not expired) invitations referencing a role. */
  countActiveByRole: (args: {
    workspaceId: string;
    roleId: string;
    now?: Date;
  }): Promise<number> => {
    const now = args.now ?? new Date();
    return db
      .select({ value: count() })
      .from(workspaceInvitations)
      .where(
        and(
          eq(workspaceInvitations.workspaceId, args.workspaceId),
          eq(workspaceInvitations.roleId, args.roleId),
          isNull(workspaceInvitations.acceptedAt),
          isNull(workspaceInvitations.revokedAt),
          gt(workspaceInvitations.expiresAt, now),
        ),
      )
      .then(([row]) => Number(row?.value ?? 0));
  },

  /** Counts open pending invitations for a batch of workspace/role pairs. */
  countOpenByWorkspaceAndRoleKeys: async (args: {
    keys: readonly WorkspaceRoleAssignmentKey[];
    now?: Date;
  }): Promise<Map<string, number>> => {
    const counts = new Map(args.keys.map((key) => [roleAssignmentKey(key), 0]));
    if (args.keys.length === 0) return counts;
    const now = args.now ?? new Date();
    const filters = args.keys.map((key) =>
      and(
        eq(workspaceInvitations.workspaceId, key.workspaceId),
        eq(workspaceInvitations.roleId, key.roleId),
      ),
    );

    const rows = await db
      .select({
        workspaceId: workspaceInvitations.workspaceId,
        roleId: workspaceInvitations.roleId,
        value: count(),
      })
      .from(workspaceInvitations)
      .where(
        and(
          isNull(workspaceInvitations.acceptedAt),
          isNull(workspaceInvitations.revokedAt),
          gt(workspaceInvitations.expiresAt, now),
          or(...filters),
        ),
      )
      .groupBy(workspaceInvitations.workspaceId, workspaceInvitations.roleId);

    for (const row of rows) {
      counts.set(roleAssignmentKey(row), Number(row.value));
    }
    return counts;
  },
});
