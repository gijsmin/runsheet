import { eq } from "drizzle-orm";
import type { AuthMembership, AuthUser } from "@/auth/auth-provider";
import type { AppDb } from "./client";
import { accountCache, workspaceCache } from "./schema";

const nowIso = () => new Date().toISOString();

/**
 * Persists the last successful bootstrap so an offline launch renders account
 * identity and workspace memberships. Non-secret fields only — credentials
 * stay in SecureStore. This cache reflects the last synchronized
 * authorization state; it grants nothing the server has not granted.
 */
export const saveAccountCache = (
  db: AppDb,
  data: { user: AuthUser; memberships: readonly AuthMembership[] },
): void => {
  db.transaction((tx) => {
    tx.delete(accountCache).run();
    tx.insert(accountCache)
      .values({
        userId: data.user.id,
        userJson: JSON.stringify(data.user),
        membershipsJson: JSON.stringify(data.memberships),
        updatedAt: nowIso(),
      })
      .run();
    for (const membership of data.memberships) {
      tx.insert(workspaceCache)
        .values({
          workspaceId: membership.workspace.id,
          accountId: data.user.id,
          name: membership.workspace.name,
          slug: membership.workspace.slug,
          permissionsJson: "[]",
          updatedAt: nowIso(),
        })
        .onConflictDoUpdate({
          target: workspaceCache.workspaceId,
          set: {
            accountId: data.user.id,
            name: membership.workspace.name,
            slug: membership.workspace.slug,
            updatedAt: nowIso(),
          },
        })
        .run();
    }
  });
};

export const loadAccountCache = (
  db: AppDb,
): { user: AuthUser; memberships: readonly AuthMembership[] } | null => {
  const rows = db.select().from(accountCache).all();
  const [row] = rows;
  if (!row) return null;
  try {
    return {
      user: JSON.parse(row.userJson) as AuthUser,
      memberships: JSON.parse(row.membershipsJson) as AuthMembership[],
    };
  } catch {
    return null;
  }
};

/** Persists the viewer's workspace permission keys for offline UI gating. */
export const saveWorkspacePermissions = (
  db: AppDb,
  workspaceId: string,
  permissions: readonly string[],
): void => {
  db.update(workspaceCache)
    .set({ permissionsJson: JSON.stringify(permissions), updatedAt: nowIso() })
    .where(eq(workspaceCache.workspaceId, workspaceId))
    .run();
};

export const loadWorkspacePermissions = (
  db: AppDb,
  workspaceId: string,
): readonly string[] => {
  const rows = db
    .select({ permissionsJson: workspaceCache.permissionsJson })
    .from(workspaceCache)
    .where(eq(workspaceCache.workspaceId, workspaceId))
    .all();
  const [row] = rows;
  if (!row) return [];
  try {
    return JSON.parse(row.permissionsJson) as string[];
  } catch {
    return [];
  }
};
