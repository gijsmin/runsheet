import { eq } from "drizzle-orm";
import { z } from "zod";
import type { AuthMembership, AuthUser } from "@/auth/auth-provider";
import type { AppDb } from "./client";
import { ensureAccountIsolation, evictWorkspaceData } from "./maintenance";
import { accountCache, workspaceCache } from "./schema";

const nowIso = () => new Date().toISOString();

const userSchema = z
  .object({
    id: z.string().min(1),
    email: z.email(),
    firstName: z.string().nullable(),
    lastName: z.string().nullable(),
    avatar: z
      .object({ id: z.string().min(1), url: z.string().min(1) })
      .nullable(),
  })
  .strict();

const membershipSchema = z
  .object({
    id: z.string().min(1),
    status: z.string(),
    workspace: z
      .object({
        id: z.string().min(1),
        name: z.string(),
        slug: z.string(),
        deactivatedAt: z.iso.datetime().nullable(),
        eventCount: z.number(),
        logo: z
          .object({ id: z.string().min(1), url: z.string().min(1) })
          .nullable(),
      })
      .strict(),
    role: z.object({ key: z.string(), name: z.string() }).strict(),
  })
  .strict();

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
  // The bootstrap now includes REMOVED memberships (workspace-list rows);
  // only ACTIVE ones authorize local data. A revoked workspace must still be
  // evicted even though its membership row remains in the response.
  const activeMemberships = data.memberships.filter(
    (membership) => membership.status === "ACTIVE",
  );
  const authorizedIds = new Set(
    activeMemberships.map((membership) => membership.workspace.id),
  );
  const cachedWorkspaceIds = db
    .select({ workspaceId: workspaceCache.workspaceId })
    .from(workspaceCache)
    .all()
    .map((row) => row.workspaceId);
  for (const workspaceId of cachedWorkspaceIds) {
    if (!authorizedIds.has(workspaceId)) evictWorkspaceData(db, workspaceId);
  }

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
    for (const membership of activeMemberships) {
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
  userId: string,
): { user: AuthUser; memberships: readonly AuthMembership[] } | null => {
  ensureAccountIsolation(db, userId);
  const rows = db
    .select()
    .from(accountCache)
    .where(eq(accountCache.userId, userId))
    .all();
  const [row] = rows;
  if (!row) return null;
  const quarantine = () => {
    db.delete(accountCache).where(eq(accountCache.userId, row.userId)).run();
  };
  try {
    const user = userSchema.safeParse(JSON.parse(row.userJson));
    const memberships = z
      .array(membershipSchema)
      .safeParse(JSON.parse(row.membershipsJson));
    if (!user.success || !memberships.success) {
      quarantine();
      return null;
    }
    return {
      user: user.data as AuthUser,
      memberships: memberships.data as AuthMembership[],
    };
  } catch {
    quarantine();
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
    const parsed = z
      .array(z.string())
      .safeParse(JSON.parse(row.permissionsJson));
    if (parsed.success) return parsed.data;
  } catch {
    // Quarantine below.
  }
  db.update(workspaceCache)
    .set({ permissionsJson: "[]", updatedAt: nowIso() })
    .where(eq(workspaceCache.workspaceId, workspaceId))
    .run();
  return [];
};
