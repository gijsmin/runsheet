import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { throwRepoInvariant } from "../errors";
import { events } from "../schema/events";
import { type File, files, type NewFile } from "../schema/files";
import { users } from "../schema/users";
import { workspaces } from "../schema/workspaces";
import type { DbClient } from "../types";

export type InsertPendingFileInput = Pick<
  NewFile,
  | "id"
  | "workspaceId"
  | "eventId"
  | "userId"
  | "kind"
  | "storageProvider"
  | "bucket"
  | "storageKey"
  | "name"
  | "mimeType"
  | "sizeBytes"
  | "uploadedBy"
  | "uploadExpiresAt"
>;

export type ActiveFileReference = {
  targetType: "workspace" | "event" | "user";
  targetId: string;
  slot: "logo_file_id" | "image_file_id" | "avatar_file_id";
};

export type FilesRepository = ReturnType<typeof createFilesRepository>;

/** Repository factory for the `files` table. */
export const createFilesRepository = (db: DbClient) => ({
  /** Finds a file row by id; returns null when missing. */
  findById: (id: string): Promise<File | null> =>
    db
      .select()
      .from(files)
      .where(eq(files.id, id))
      .limit(1)
      .then(([row]) => row ?? null),

  /** Finds file rows by id; returns matching rows in no particular order. */
  findByIds: (args: { ids: readonly string[] }): Promise<File[]> => {
    if (args.ids.length === 0) return Promise.resolve([]);
    return db
      .select()
      .from(files)
      .where(inArray(files.id, [...args.ids]));
  },

  /** Finds a file by exact provider/bucket/storage key identity. */
  findByStorageIdentity: (args: {
    storageProvider: string;
    bucket: string;
    storageKey: string;
  }): Promise<File | null> =>
    db
      .select()
      .from(files)
      .where(
        and(
          eq(files.storageProvider, args.storageProvider),
          eq(files.bucket, args.bucket),
          eq(files.storageKey, args.storageKey),
        ),
      )
      .limit(1)
      .then(([row]) => row ?? null),

  /** Inserts a pending file upload row. */
  insertPending: (input: InsertPendingFileInput): Promise<File> =>
    db
      .insert(files)
      .values({ ...input, status: "pending" })
      .returning()
      .then(([row]) => {
        if (!row)
          return throwRepoInvariant(
            "files",
            "insertPending",
            "insert returned no rows",
          );
        return row;
      }),

  /** Atomically marks a pending, non-deleted file as uploaded. */
  markUploaded: (
    id: string,
    args: { mimeType: string; sizeBytes: number; completedAt?: Date },
  ): Promise<File | null> => {
    const now = args.completedAt ?? new Date();
    return db
      .update(files)
      .set({
        status: "uploaded",
        mimeType: args.mimeType,
        sizeBytes: args.sizeBytes,
        completedAt: now,
        updatedAt: now,
      })
      .where(
        and(
          eq(files.id, id),
          eq(files.status, "pending"),
          isNull(files.deletedAt),
        ),
      )
      .returning()
      .then(([row]) => row ?? null);
  },

  /** Marks a pending file as failed; non-pending rows are left unchanged. */
  markFailed: (id: string, updatedAt = new Date()): Promise<File | null> =>
    db
      .update(files)
      .set({ status: "failed", updatedAt })
      .where(and(eq(files.id, id), eq(files.status, "pending")))
      .returning()
      .then(([row]) => row ?? null),

  /** Marks a file deleted when it has not already been product-deleted. */
  markDeleted: (id: string, deletedAt = new Date()): Promise<File | null> =>
    db
      .update(files)
      .set({ deletedAt, updatedAt: deletedAt })
      .where(and(eq(files.id, id), isNull(files.deletedAt)))
      .returning()
      .then(([row]) => row ?? null),

  /** Marks a file deleted only when no active 0004 slot FK currently references it. */
  markDeletedIfUnreferenced: (
    id: string,
    deletedAt = new Date(),
  ): Promise<File | null> =>
    db
      .update(files)
      .set({ deletedAt, updatedAt: deletedAt })
      .where(
        sql`${files.id} = ${id}
          AND ${files.deletedAt} IS NULL
          AND NOT EXISTS (
            SELECT 1 FROM ${workspaces}
            WHERE ${workspaces.logoFileId} = ${files.id}
          )
          AND NOT EXISTS (
            SELECT 1 FROM ${events}
            WHERE ${events.imageFileId} = ${files.id}
              AND ${events.deletedAt} IS NULL
          )
          AND NOT EXISTS (
            SELECT 1 FROM ${users}
            WHERE ${users.avatarFileId} = ${files.id}
          )`,
      )
      .returning()
      .then(([row]) => row ?? null),

  /** Marks storage cleanup complete for an already product-deleted file. */
  markStorageDeleted: (
    id: string,
    storageDeletedAt = new Date(),
  ): Promise<File | null> =>
    db
      .update(files)
      .set({ storageDeletedAt, updatedAt: storageDeletedAt })
      .where(and(eq(files.id, id), isNull(files.storageDeletedAt)))
      .returning()
      .then(([row]) => row ?? null),

  /** Guarded no-op update used by link mutations to serialize with product delete. */
  guardUploadedActive: (id: string): Promise<File | null> =>
    db
      .update(files)
      .set({ updatedAt: sql`${files.updatedAt}` })
      .where(
        and(
          eq(files.id, id),
          eq(files.status, "uploaded"),
          isNull(files.deletedAt),
        ),
      )
      .returning()
      .then(([row]) => row ?? null),

  /** Finds active parent FK references to a file across the 0004 slots. */
  findActiveFileReferences: async (
    id: string,
  ): Promise<ActiveFileReference[]> => {
    const [workspaceRows, eventRows, userRows] = await Promise.all([
      db
        .select({ id: workspaces.id })
        .from(workspaces)
        .where(eq(workspaces.logoFileId, id)),
      db
        .select({ id: events.id })
        .from(events)
        .where(and(eq(events.imageFileId, id), isNull(events.deletedAt))),
      db.select({ id: users.id }).from(users).where(eq(users.avatarFileId, id)),
    ]);

    return [
      ...workspaceRows.map(
        (row): ActiveFileReference => ({
          targetType: "workspace",
          targetId: row.id,
          slot: "logo_file_id",
        }),
      ),
      ...eventRows.map(
        (row): ActiveFileReference => ({
          targetType: "event",
          targetId: row.id,
          slot: "image_file_id",
        }),
      ),
      ...userRows.map(
        (row): ActiveFileReference => ({
          targetType: "user",
          targetId: row.id,
          slot: "avatar_file_id",
        }),
      ),
    ];
  },
});
