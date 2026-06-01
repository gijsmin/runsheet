import type { WorkspaceMembership } from "../../schema";
import { workspaceMemberships } from "../../schema";
import type { DbClient } from "../../types";
import { getSystemRole } from "./system-roles";

export { getSystemRole };

export const insertTestMembership = async (
  db: DbClient,
  args: {
    workspaceId: string;
    userId: string;
    roleId: string;
    status?: WorkspaceMembership["status"];
    joinedAt?: Date;
    removedAt?: Date;
  },
): Promise<WorkspaceMembership> => {
  const [row] = await db
    .insert(workspaceMemberships)
    .values({
      workspaceId: args.workspaceId,
      userId: args.userId,
      roleId: args.roleId,
      status: args.status ?? "active",
      joinedAt: args.joinedAt ?? new Date(),
      removedAt: args.removedAt,
    })
    .returning();
  if (!row) {
    throw new Error("insertTestMembership: insert returned no rows");
  }
  return row;
};
