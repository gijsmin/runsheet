import type { Db, Role, WorkspaceMembership } from "@runsheet/database";
import { roles, workspaceMemberships } from "@runsheet/database";
import { and, eq } from "drizzle-orm";

/** Loads a seeded system role or throws if missing. */
export const getSystemRole = async (
  db: Db,
  scope: Role["scope"],
  key: string,
): Promise<Role> => {
  const rows = await db
    .select()
    .from(roles)
    .where(and(eq(roles.scope, scope), eq(roles.key, key)));
  const role = rows[0];
  if (!role) {
    throw new Error(
      `getSystemRole: no role found for scope=${scope}, key=${key}`,
    );
  }
  return role;
};

/** Inserts a workspace membership fixture and returns it. */
export const insertTestMembership = async (
  db: Db,
  args: {
    workspaceId: string;
    userId: string;
    roleId: string;
    status?: WorkspaceMembership["status"];
    joinedAt?: Date;
    removedAt?: Date;
  },
): Promise<WorkspaceMembership> => {
  const rows = await db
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
  const row = rows[0];
  if (!row) {
    throw new Error("insertTestMembership: insert returned no rows");
  }
  return row;
};
