import { and, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import type { AppDb } from "@/db/client";
import { attendees, outboxOperations, syncConflicts } from "@/db/schema";

const nowIso = () => new Date().toISOString();

type DbLike = Pick<AppDb, "select" | "insert" | "update" | "delete">;

export type NewSyncConflict = {
  accountId: string;
  workspaceId: string;
  eventId: string;
  entityLocalId: string;
  fields: readonly string[];
  serverSnapshot: unknown;
  localSnapshot: unknown;
  outboxOperationIds: readonly number[];
};

/** One unresolved conflict per entity — a newer detection replaces the older. */
export const recordConflict = (db: DbLike, conflict: NewSyncConflict): void => {
  db.delete(syncConflicts)
    .where(
      and(
        eq(syncConflicts.entityLocalId, conflict.entityLocalId),
        isNull(syncConflicts.resolvedAt),
      ),
    )
    .run();
  db.insert(syncConflicts)
    .values({
      accountId: conflict.accountId,
      workspaceId: conflict.workspaceId,
      eventId: conflict.eventId,
      entityType: "attendee",
      entityLocalId: conflict.entityLocalId,
      fieldsJson: JSON.stringify(conflict.fields),
      serverSnapshotJson: JSON.stringify(conflict.serverSnapshot),
      localSnapshotJson: JSON.stringify(conflict.localSnapshot),
      outboxOperationIdsJson: JSON.stringify(conflict.outboxOperationIds),
      createdAt: nowIso(),
    })
    .run();
};

export type SyncConflictRow = typeof syncConflicts.$inferSelect;

const conflictSnapshotSchema = z
  .object({
    name: z.string().optional(),
    email: z.string().nullable().optional(),
    guestlistId: z.string().min(1).optional(),
    eventDateIds: z.array(z.string().min(1)).optional(),
    customFieldValues: z
      .array(
        z
          .object({ customFieldId: z.string().min(1), value: z.unknown() })
          .strict(),
      )
      .optional(),
    deleted: z.literal(true).optional(),
    deletedAt: z.iso.datetime().optional(),
  })
  .strict();

export type ConflictSnapshot = z.infer<typeof conflictSnapshotSchema>;

/** Validates all persisted JSON before a conflict can drive destructive recovery. */
export const parseConflictRecord = (
  row: SyncConflictRow,
): {
  fields: readonly string[];
  serverSnapshot: ConflictSnapshot;
  localSnapshot: ConflictSnapshot;
  outboxOperationIds: readonly number[];
} | null => {
  try {
    const fields = z
      .array(z.string().min(1))
      .safeParse(JSON.parse(row.fieldsJson));
    const serverSnapshot = conflictSnapshotSchema.safeParse(
      JSON.parse(row.serverSnapshotJson),
    );
    const localSnapshot = conflictSnapshotSchema.safeParse(
      JSON.parse(row.localSnapshotJson),
    );
    const outboxOperationIds = z
      .array(z.number().int().positive())
      .safeParse(JSON.parse(row.outboxOperationIdsJson));
    if (
      !fields.success ||
      !serverSnapshot.success ||
      !localSnapshot.success ||
      !outboxOperationIds.success
    ) {
      return null;
    }
    return {
      fields: fields.data,
      serverSnapshot: serverSnapshot.data,
      localSnapshot: localSnapshot.data,
      outboxOperationIds: outboxOperationIds.data,
    };
  } catch {
    return null;
  }
};

export const unresolvedConflictForEntity = (
  db: DbLike,
  entityLocalId: string,
): SyncConflictRow | null => {
  const rows = db
    .select()
    .from(syncConflicts)
    .where(
      and(
        eq(syncConflicts.entityLocalId, entityLocalId),
        isNull(syncConflicts.resolvedAt),
      ),
    )
    .all();
  return rows[0] ?? null;
};

export const countUnresolvedConflicts = (
  db: DbLike,
  scope?: { workspaceId?: string },
): number => {
  const rows = db
    .select({ count: sql<number>`COUNT(*)` })
    .from(syncConflicts)
    .where(
      scope?.workspaceId
        ? and(
            eq(syncConflicts.workspaceId, scope.workspaceId),
            isNull(syncConflicts.resolvedAt),
          )
        : isNull(syncConflicts.resolvedAt),
    )
    .all();
  return rows[0]?.count ?? 0;
};

/**
 * Marks a conflict resolved and normalizes the row's sync status. The domain
 * effects (re-queueing an update / adopting the server snapshot) are the
 * write-repository's job — this only closes the bookkeeping.
 */
export const markConflictResolved = (
  db: DbLike,
  conflictId: number,
  resolution: "kept_local" | "took_server",
): void => {
  db.update(syncConflicts)
    .set({ resolvedAt: nowIso(), resolution })
    .where(eq(syncConflicts.id, conflictId))
    .run();
};

/** Entities whose row still says conflict but have no unresolved record left. */
export const clearConflictFlag = (db: DbLike, entityLocalId: string): void => {
  const remaining = unresolvedConflictForEntity(db, entityLocalId);
  if (remaining) return;
  const rows = db
    .select({ id: outboxOperations.id })
    .from(outboxOperations)
    .where(eq(outboxOperations.entityLocalId, entityLocalId))
    .all();
  db.update(attendees)
    .set({ syncStatus: rows.length > 0 ? "pending" : "synced" })
    .where(eq(attendees.id, entityLocalId))
    .run();
};
