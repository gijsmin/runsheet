import { and, asc, eq, gt, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import { throwRepoInvariant } from "../errors";
import { files } from "../schema/files";
import {
  type NewWorkspace,
  type Workspace,
  workspaces,
} from "../schema/workspaces";
import type { DbClient } from "../types";

export type CreateWorkspaceInput = Pick<NewWorkspace, "name" | "slug">;

export type UpdateWorkspaceInput = Partial<
  Pick<
    NewWorkspace,
    "name" | "slug" | "defaultTimezone" | "defaultLocale" | "startOfWeek"
  >
>;

export type WorkspacesRepository = ReturnType<
  typeof createWorkspacesRepository
>;

/** Repository factory for the `workspaces` table. */
export const createWorkspacesRepository = (db: DbClient) => ({
  /** Inserts a workspace row and returns the inserted record. */
  create: (input: CreateWorkspaceInput): Promise<Workspace> =>
    db
      .insert(workspaces)
      .values(input)
      .returning()
      .then(([row]) => {
        if (!row)
          return throwRepoInvariant(
            "workspaces",
            "create",
            "insert returned no rows",
          );
        return row;
      }),

  /**
   * Inserts a workspace row, returning null when the slug is already taken.
   * Uses `ON CONFLICT DO NOTHING` so the calling transaction is not aborted
   * by a unique-violation when retrying with a different slug candidate.
   */
  createIfSlugAvailable: (
    input: CreateWorkspaceInput,
  ): Promise<Workspace | null> =>
    db
      .insert(workspaces)
      .values(input)
      .onConflictDoNothing({ target: workspaces.slug })
      .returning()
      .then(([row]) => row ?? null),

  /** Finds a workspace by id; returns null when missing. */
  findById: (id: string): Promise<Workspace | null> =>
    db
      .select()
      .from(workspaces)
      .where(eq(workspaces.id, id))
      .limit(1)
      .then(([row]) => row ?? null),

  /** Finds a workspace by id and locks the row for the current transaction. */
  findByIdForUpdate: (id: string): Promise<Workspace | null> =>
    db
      .select()
      .from(workspaces)
      .where(eq(workspaces.id, id))
      .limit(1)
      .for("update")
      .then(([row]) => row ?? null),

  /** Finds workspaces by id; returns matching rows in no particular order. */
  findByIds: (args: { ids: readonly string[] }): Promise<Workspace[]> => {
    if (args.ids.length === 0) return Promise.resolve([]);
    return db
      .select()
      .from(workspaces)
      .where(inArray(workspaces.id, [...args.ids]));
  },

  /** Finds a workspace by slug; returns null when missing. */
  findBySlug: (slug: string): Promise<Workspace | null> =>
    db
      .select()
      .from(workspaces)
      .where(eq(workspaces.slug, slug))
      .limit(1)
      .then(([row]) => row ?? null),

  /** Lists active workspace ids in a stable cursor order for idempotent billing reconciliation. */
  listActiveIdsForBillingReconciliation: (args: {
    afterId?: string;
    limit: number;
  }): Promise<string[]> =>
    db
      .select({ id: workspaces.id })
      .from(workspaces)
      .where(
        args.afterId
          ? and(
              isNull(workspaces.deactivatedAt),
              gt(workspaces.id, args.afterId),
            )
          : isNull(workspaces.deactivatedAt),
      )
      .orderBy(asc(workspaces.id))
      .limit(args.limit)
      .then((rows) => rows.map((row) => row.id)),

  /** Updates a workspace's mutable fields and stamps `updatedAt`. */
  update: (id: string, input: UpdateWorkspaceInput): Promise<Workspace> => {
    const patch: Partial<NewWorkspace> = { updatedAt: new Date() };
    if (input.name !== undefined) patch.name = input.name;
    if (input.slug !== undefined) patch.slug = input.slug;
    if (input.defaultTimezone !== undefined) {
      patch.defaultTimezone = input.defaultTimezone;
    }
    if (input.defaultLocale !== undefined) {
      patch.defaultLocale = input.defaultLocale;
    }
    if (input.startOfWeek !== undefined) patch.startOfWeek = input.startOfWeek;
    return db
      .update(workspaces)
      .set(patch)
      .where(eq(workspaces.id, id))
      .returning()
      .then(([row]) => {
        if (!row)
          return throwRepoInvariant(
            "workspaces",
            "update",
            "update returned no rows",
          );
        return row;
      });
  },

  /** Deactivates an active workspace; returns null when it is already deactivated or missing. */
  deactivateIfActive: (args: {
    id: string;
    deactivatedAt: Date;
    deactivatedBy: string;
    updatedAt?: Date;
  }): Promise<Workspace | null> =>
    db
      .update(workspaces)
      .set({
        deactivatedAt: args.deactivatedAt,
        deactivatedBy: args.deactivatedBy,
        updatedAt: args.updatedAt ?? args.deactivatedAt,
      })
      .where(and(eq(workspaces.id, args.id), isNull(workspaces.deactivatedAt)))
      .returning()
      .then(([row]) => row ?? null),

  /** Restores a deactivated workspace; returns null when it is already active or missing. */
  restoreIfDeactivated: (args: {
    id: string;
    updatedAt?: Date;
  }): Promise<Workspace | null> => {
    const updatedAt = args.updatedAt ?? new Date();
    return db
      .update(workspaces)
      .set({
        deactivatedAt: null,
        deactivatedBy: null,
        updatedAt,
      })
      .where(
        and(eq(workspaces.id, args.id), isNotNull(workspaces.deactivatedAt)),
      )
      .returning()
      .then(([row]) => row ?? null);
  },

  /** Sets or clears the workspace logo file FK, guarded so deleted/non-uploaded files cannot be linked during races. */
  setLogoFileId: (args: {
    id: string;
    fileId: string | null;
    updatedAt?: Date;
  }): Promise<Workspace | null> =>
    db
      .update(workspaces)
      .set({
        logoFileId: args.fileId,
        updatedAt: args.updatedAt ?? new Date(),
      })
      .where(
        sql`${workspaces.id} = ${args.id} AND (${args.fileId}::uuid IS NULL OR EXISTS (
          SELECT 1 FROM ${files}
          WHERE ${files.id} = ${args.fileId}
            AND ${files.kind} = 'workspace_logo'
            AND ${files.workspaceId} = ${workspaces.id}
            AND ${files.status} = 'uploaded'
            AND ${files.deletedAt} IS NULL
        ))`,
      )
      .returning()
      .then(([row]) => row ?? null),
});
