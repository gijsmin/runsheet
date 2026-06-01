import type { DbClient } from "@runsheet/database";
import { roles } from "@runsheet/database";
import { and, eq } from "drizzle-orm";
import {
  SYSTEM_EVENT_ROLES,
  SYSTEM_WORKSPACE_ROLES,
  type SystemRoleSeed,
} from "@/core/permissions";

const arrayEquals = (a: readonly string[], b: readonly string[]): boolean => {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
};

const upsertSystemRole = async (
  db: DbClient,
  seed: SystemRoleSeed,
): Promise<void> => {
  const existing = await db
    .select()
    .from(roles)
    .where(
      and(
        eq(roles.scope, seed.scope),
        eq(roles.key, seed.key),
        eq(roles.isSystem, true),
      ),
    )
    .limit(1);

  // Empty seed.description maps to NULL in the DB (the column is nullable).
  // Normalize on both branches so re-runs produce no diff.
  const expectedDescription = seed.description === "" ? null : seed.description;
  const nextPermissions = [...seed.permissions];

  const row = existing[0];
  if (!row) {
    await db.insert(roles).values({
      workspaceId: null,
      scope: seed.scope,
      key: seed.key,
      name: seed.name,
      description: expectedDescription,
      permissions: nextPermissions,
      isSystem: true,
    });
    return;
  }

  const needsUpdate =
    row.name !== seed.name ||
    row.description !== expectedDescription ||
    !arrayEquals(row.permissions ?? [], nextPermissions);

  if (!needsUpdate) return;

  // Canonical repair: update to spec-defined values. Follows the existing
  // repo convention (auth-sessions.repo.ts) of setting updatedAt manually
  // because the schema has no $onUpdate.
  await db
    .update(roles)
    .set({
      name: seed.name,
      description: expectedDescription,
      permissions: nextPermissions,
      updatedAt: new Date(),
    })
    .where(eq(roles.id, row.id));
};

/** Inserts or updates every system role to match its declared spec. Idempotent. */
const seedSystemRoles = async (db: DbClient): Promise<void> => {
  for (const role of SYSTEM_WORKSPACE_ROLES) await upsertSystemRole(db, role);
  for (const role of SYSTEM_EVENT_ROLES) await upsertSystemRole(db, role);
};

/** Seeds production-safe system data (roles/permissions). Never creates users or workspaces. */
export const seedSystemData = async (db: DbClient): Promise<void> => {
  await seedSystemRoles(db);
};
