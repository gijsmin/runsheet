import { and, eq, inArray, sql } from "drizzle-orm";
import type { WorkspaceMembershipStatus } from "../../enums";
import { throwRepoInvariant } from "../../errors";
import type { WorkspaceMembership } from "../../schema";
import { users, workspaceMemberships } from "../../schema";
import type { DbClient } from "../../types";
import type { CreateMembershipInput } from "./types";

/** Builds workspace membership CRUD and simple lookup repository methods. */
export const createWorkspaceMembershipCoreRepository = (db: DbClient) => ({
  /** Inserts a workspace membership row. */
  create: (input: CreateMembershipInput): Promise<WorkspaceMembership> =>
    db
      .insert(workspaceMemberships)
      .values({
        workspaceId: input.workspaceId,
        userId: input.userId,
        roleId: input.roleId,
        status: input.status,
        joinedAt: input.joinedAt,
        invitedBy: input.invitedBy ?? null,
      })
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "workspaceMemberships",
            "create",
            "insert returned no rows",
          );
        }
        return row;
      }),

  /** Finds an active (`status = 'active'`) membership for a user in a workspace. */
  findActiveByUserAndWorkspace: (params: {
    userId: string;
    workspaceId: string;
  }): Promise<WorkspaceMembership | null> =>
    db
      .select()
      .from(workspaceMemberships)
      .where(
        and(
          eq(workspaceMemberships.userId, params.userId),
          eq(workspaceMemberships.workspaceId, params.workspaceId),
          eq(workspaceMemberships.status, "active"),
        ),
      )
      .limit(1)
      .then(([row]) => row ?? null),

  /** Finds an active membership by id; returns null for removed rows. */
  findByIdActive: (id: string): Promise<WorkspaceMembership | null> =>
    db
      .select()
      .from(workspaceMemberships)
      .where(
        and(
          eq(workspaceMemberships.id, id),
          eq(workspaceMemberships.status, "active"),
        ),
      )
      .limit(1)
      .then(([row]) => row ?? null),

  /** Finds an active membership by id inside one workspace; returns null for missing, removed, or cross-workspace rows. */
  findActiveByIdInWorkspace: (args: {
    id: string;
    workspaceId: string;
  }): Promise<WorkspaceMembership | null> =>
    db
      .select()
      .from(workspaceMemberships)
      .where(
        and(
          eq(workspaceMemberships.id, args.id),
          eq(workspaceMemberships.workspaceId, args.workspaceId),
          eq(workspaceMemberships.status, "active"),
        ),
      )
      .limit(1)
      .then(([row]) => row ?? null),

  /** Serializes membership invariant checks and writes for a workspace inside the current transaction. */
  lockWorkspaceMemberships: async (workspaceId: string): Promise<void> => {
    await db.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${workspaceId}, 0::bigint))`,
    );
  },

  /** Changes a membership's `roleId` and stamps `updatedAt`. */
  updateRole: (args: {
    id: string;
    roleId: string;
    updatedAt?: Date;
  }): Promise<WorkspaceMembership> =>
    db
      .update(workspaceMemberships)
      .set({ roleId: args.roleId, updatedAt: args.updatedAt ?? new Date() })
      .where(
        and(
          eq(workspaceMemberships.id, args.id),
          eq(workspaceMemberships.status, "active"),
        ),
      )
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "workspaceMemberships",
            "updateRole",
            "update returned no rows",
          );
        }
        return row;
      }),

  /** Updates a membership's free-text `title` (null clears it) and stamps `updatedAt`. */
  updateTitle: (args: {
    id: string;
    title: string | null;
    updatedAt?: Date;
  }): Promise<WorkspaceMembership> =>
    db
      .update(workspaceMemberships)
      .set({ title: args.title, updatedAt: args.updatedAt ?? new Date() })
      .where(
        and(
          eq(workspaceMemberships.id, args.id),
          eq(workspaceMemberships.status, "active"),
        ),
      )
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "workspaceMemberships",
            "updateTitle",
            "update returned no rows",
          );
        }
        return row;
      }),

  /** Marks a membership `removed` with a `removedAt` timestamp; final transition. */
  markRemoved: (args: {
    id: string;
    removedAt: Date;
    updatedAt?: Date;
  }): Promise<WorkspaceMembership> =>
    db
      .update(workspaceMemberships)
      .set({
        status: "removed",
        removedAt: args.removedAt,
        updatedAt: args.updatedAt ?? new Date(),
      })
      .where(
        and(
          eq(workspaceMemberships.id, args.id),
          eq(workspaceMemberships.status, "active"),
        ),
      )
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "workspaceMemberships",
            "markRemoved",
            "update returned no rows",
          );
        }
        return row;
      }),

  /** Returns true when the user already holds any membership row (any status, any workspace); used to detect a user's first workspace. */
  existsAnyByUser: (userId: string): Promise<boolean> =>
    db
      .select({ id: workspaceMemberships.id })
      .from(workspaceMemberships)
      .where(eq(workspaceMemberships.userId, userId))
      .limit(1)
      .then((rows) => rows.length > 0),

  /** Checks for any active membership in a workspace whose user has the given pre-normalized email; this repo does not normalize. */
  existsActiveByEmailInWorkspace: (params: {
    workspaceId: string;
    normalizedEmail: string;
  }): Promise<boolean> =>
    db
      .select({ id: workspaceMemberships.id })
      .from(workspaceMemberships)
      .innerJoin(users, eq(workspaceMemberships.userId, users.id))
      .where(
        and(
          eq(workspaceMemberships.workspaceId, params.workspaceId),
          eq(workspaceMemberships.status, "active"),
          eq(users.email, params.normalizedEmail),
        ),
      )
      .limit(1)
      .then((rows) => rows.length > 0),

  /** Lists workspace memberships, optionally filtered by status; defaults to active-only. */
  listForWorkspace: (args: {
    workspaceId: string;
    statuses?: readonly WorkspaceMembershipStatus[];
  }): Promise<WorkspaceMembership[]> => {
    const statuses = args.statuses ?? (["active"] as const);
    if (statuses.length === 0) return Promise.resolve([]);
    return db
      .select()
      .from(workspaceMemberships)
      .where(
        and(
          eq(workspaceMemberships.workspaceId, args.workspaceId),
          inArray(workspaceMemberships.status, [...statuses]),
        ),
      );
  },
});
