import { and, eq } from "drizzle-orm";
import { type Role, roles } from "../../schema";
import type { DbClient } from "../../types";

type SystemRoleSeed = {
  scope: Role["scope"];
  key: string;
  name: string;
};

const SYSTEM_ROLE_SEEDS: readonly SystemRoleSeed[] = [
  { scope: "workspace", key: "owner", name: "Owner" },
  { scope: "workspace", key: "admin", name: "Admin" },
  { scope: "workspace", key: "event_creator", name: "Event creator" },
  {
    scope: "workspace",
    key: "guestlist_manager",
    name: "Guestlist manager",
  },
  { scope: "workspace", key: "checkin_staff", name: "Check-in staff" },
  { scope: "workspace", key: "viewer", name: "Viewer" },
  { scope: "event", key: "event_manager", name: "Event manager" },
  { scope: "event", key: "guestlist_manager", name: "Guestlist manager" },
  { scope: "event", key: "checkin_staff", name: "Check-in staff" },
  { scope: "event", key: "viewer", name: "Viewer" },
];

export const seedMinimalSystemRoles = async (db: DbClient): Promise<void> => {
  for (const seed of SYSTEM_ROLE_SEEDS) {
    await db
      .insert(roles)
      .values({
        workspaceId: null,
        scope: seed.scope,
        key: seed.key,
        name: seed.name,
        permissions: [],
        isSystem: true,
      })
      .onConflictDoNothing();
  }
};

export const getSystemRole = async (
  db: DbClient,
  scope: Role["scope"],
  key: string,
): Promise<Role> => {
  const [role] = await db
    .select()
    .from(roles)
    .where(and(eq(roles.scope, scope), eq(roles.key, key)))
    .limit(1);
  if (!role) {
    throw new Error(
      `getSystemRole: no role found for scope=${scope}, key=${key}`,
    );
  }
  return role;
};
