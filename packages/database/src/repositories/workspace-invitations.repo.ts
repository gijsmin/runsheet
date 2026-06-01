import { and, asc, count, desc, eq, gt, isNull, or, sql } from "drizzle-orm";
import { throwRepoInvariant } from "../errors";
import {
  type NewWorkspaceInvitation,
  type WorkspaceInvitation,
  workspaceInvitations,
} from "../schema/workspace-invitations";
import type { DbClient } from "../types";
import {
  roleAssignmentKey,
  type WorkspaceRoleAssignmentKey,
} from "./workspace-memberships.repo";

export type CreateInvitationInput = Pick<
  NewWorkspaceInvitation,
  "workspaceId" | "email" | "roleId" | "tokenHash" | "invitedBy" | "expiresAt"
> &
  Partial<Pick<NewWorkspaceInvitation, "id" | "eventGrants">>;

export type WorkspaceInvitationsRepository = ReturnType<
  typeof createWorkspaceInvitationsRepository
>;

export type WorkspaceInvitationConnectionPage = {
  rows: WorkspaceInvitation[];
  totalCount: number;
  hasNextPage: boolean;
  endCursor: string | null;
  cursors: string[];
};

/** Repository factory for the `workspace_invitations` table. */
export const createWorkspaceInvitationsRepository = (db: DbClient) => ({
  /** Inserts a workspace invitation row; this repo does not hash tokens or normalize email. */
  create: (input: CreateInvitationInput): Promise<WorkspaceInvitation> =>
    db
      .insert(workspaceInvitations)
      .values(input)
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "workspaceInvitations",
            "create",
            "insert returned no rows",
          );
        }
        return row;
      }),

  /** Finds an active invitation by normalized email, excluding accepted, revoked, and expired rows. */
  findActiveByEmail: (args: {
    workspaceId: string;
    normalizedEmail: string;
    now?: Date;
  }): Promise<WorkspaceInvitation | null> => {
    const now = args.now ?? new Date();
    return db
      .select()
      .from(workspaceInvitations)
      .where(
        and(
          eq(workspaceInvitations.workspaceId, args.workspaceId),
          eq(workspaceInvitations.email, args.normalizedEmail),
          isNull(workspaceInvitations.acceptedAt),
          isNull(workspaceInvitations.revokedAt),
          gt(workspaceInvitations.expiresAt, now),
        ),
      )
      .limit(1)
      .then(([row]) => row ?? null);
  },

  /** Finds an invitation by its hashed token, regardless of state. */
  findByTokenHash: (tokenHash: string): Promise<WorkspaceInvitation | null> =>
    db
      .select()
      .from(workspaceInvitations)
      .where(eq(workspaceInvitations.tokenHash, tokenHash))
      .limit(1)
      .then(([row]) => row ?? null),

  /** Finds an invitation by id; returns null when missing. */
  findById: (id: string): Promise<WorkspaceInvitation | null> =>
    db
      .select()
      .from(workspaceInvitations)
      .where(eq(workspaceInvitations.id, id))
      .limit(1)
      .then(([row]) => row ?? null),

  /** Sets `revokedAt` on an invitation; the revoke reason lives in activity metadata, not on the row. */
  markRevoked: (args: {
    id: string;
    revokedAt: Date;
    updatedAt?: Date;
  }): Promise<WorkspaceInvitation> =>
    db
      .update(workspaceInvitations)
      .set({
        revokedAt: args.revokedAt,
        updatedAt: args.updatedAt ?? new Date(),
      })
      .where(eq(workspaceInvitations.id, args.id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "workspaceInvitations",
            "markRevoked",
            "update returned no rows",
          );
        }
        return row;
      }),

  /** Sets `acceptedAt` and `acceptedBy` on an invitation. */
  markAccepted: (args: {
    id: string;
    acceptedAt: Date;
    acceptedByUserId: string;
    updatedAt?: Date;
  }): Promise<WorkspaceInvitation> =>
    db
      .update(workspaceInvitations)
      .set({
        acceptedAt: args.acceptedAt,
        acceptedBy: args.acceptedByUserId,
        updatedAt: args.updatedAt ?? new Date(),
      })
      .where(eq(workspaceInvitations.id, args.id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "workspaceInvitations",
            "markAccepted",
            "update returned no rows",
          );
        }
        return row;
      }),

  /** Marks an invitation revoked only when it is still pending; returns null otherwise. Race-safe for concurrent revoke/accept attempts. Expiry does not block revocation. */
  markRevokedIfPending: (args: {
    id: string;
    revokedAt: Date;
  }): Promise<WorkspaceInvitation | null> =>
    db
      .update(workspaceInvitations)
      .set({
        revokedAt: args.revokedAt,
        updatedAt: args.revokedAt,
      })
      .where(
        and(
          eq(workspaceInvitations.id, args.id),
          isNull(workspaceInvitations.acceptedAt),
          isNull(workspaceInvitations.revokedAt),
        ),
      )
      .returning()
      .then(([row]) => row ?? null),

  /** Marks an invitation accepted only when it is still pending and not yet expired; returns null otherwise. Race-safe for concurrent accept/revoke attempts. */
  markAcceptedIfPending: (args: {
    id: string;
    acceptedAt: Date;
    acceptedByUserId: string;
  }): Promise<WorkspaceInvitation | null> =>
    db
      .update(workspaceInvitations)
      .set({
        acceptedAt: args.acceptedAt,
        acceptedBy: args.acceptedByUserId,
        updatedAt: args.acceptedAt,
      })
      .where(
        and(
          eq(workspaceInvitations.id, args.id),
          isNull(workspaceInvitations.acceptedAt),
          isNull(workspaceInvitations.revokedAt),
          gt(workspaceInvitations.expiresAt, args.acceptedAt),
        ),
      )
      .returning()
      .then(([row]) => row ?? null),

  /** Counts active (not accepted, not revoked, not expired) invitations referencing a role. */
  countActiveByRole: (args: {
    workspaceId: string;
    roleId: string;
    now?: Date;
  }): Promise<number> => {
    const now = args.now ?? new Date();
    return db
      .select({ value: count() })
      .from(workspaceInvitations)
      .where(
        and(
          eq(workspaceInvitations.workspaceId, args.workspaceId),
          eq(workspaceInvitations.roleId, args.roleId),
          isNull(workspaceInvitations.acceptedAt),
          isNull(workspaceInvitations.revokedAt),
          gt(workspaceInvitations.expiresAt, now),
        ),
      )
      .then(([row]) => Number(row?.value ?? 0));
  },

  /** Counts open pending invitations for a batch of workspace/role pairs. */
  countOpenByWorkspaceAndRoleKeys: async (args: {
    keys: readonly WorkspaceRoleAssignmentKey[];
    now?: Date;
  }): Promise<Map<string, number>> => {
    const counts = new Map(args.keys.map((key) => [roleAssignmentKey(key), 0]));
    if (args.keys.length === 0) return counts;
    const now = args.now ?? new Date();
    const filters = args.keys.map((key) =>
      and(
        eq(workspaceInvitations.workspaceId, key.workspaceId),
        eq(workspaceInvitations.roleId, key.roleId),
      ),
    );

    const rows = await db
      .select({
        workspaceId: workspaceInvitations.workspaceId,
        roleId: workspaceInvitations.roleId,
        value: count(),
      })
      .from(workspaceInvitations)
      .where(
        and(
          isNull(workspaceInvitations.acceptedAt),
          isNull(workspaceInvitations.revokedAt),
          gt(workspaceInvitations.expiresAt, now),
          or(...filters),
        ),
      )
      .groupBy(workspaceInvitations.workspaceId, workspaceInvitations.roleId);

    for (const row of rows) {
      counts.set(roleAssignmentKey(row), Number(row.value));
    }
    return counts;
  },

  /** Lists open pending invitations assigned to a workspace role. */
  listOpenByWorkspaceAndRole: async (args: {
    workspaceId: string;
    roleId: string;
    first: number;
    after: string | null;
    now?: Date;
  }): Promise<WorkspaceInvitationConnectionPage> => {
    const first = normalizeConnectionFirst(args.first);
    const offset = decodeOffsetCursor(args.after);
    const now = args.now ?? new Date();
    const filters = and(
      eq(workspaceInvitations.workspaceId, args.workspaceId),
      eq(workspaceInvitations.roleId, args.roleId),
      isNull(workspaceInvitations.acceptedAt),
      isNull(workspaceInvitations.revokedAt),
      gt(workspaceInvitations.expiresAt, now),
    );
    const [countRow] = await db
      .select({ value: count() })
      .from(workspaceInvitations)
      .where(filters);
    const totalCount = Number(countRow?.value ?? 0);
    const rows = await db
      .select()
      .from(workspaceInvitations)
      .where(filters)
      .orderBy(
        asc(workspaceInvitations.createdAt),
        asc(workspaceInvitations.id),
      )
      .limit(first + 1)
      .offset(offset);

    const pageRows = rows.slice(0, first);
    const cursors = pageRows.map((_, index) =>
      encodeOffsetCursor(offset + index + 1),
    );

    return {
      rows: pageRows,
      totalCount,
      hasNextPage: rows.length > first,
      endCursor: cursors.at(-1) ?? null,
      cursors,
    };
  },

  /** Returns true when an active pending invitation carries an event-grant JSON entry for this role. */
  existsActiveEventGrantByRole: (args: {
    workspaceId: string;
    roleId: string;
    now?: Date;
  }): Promise<boolean> => {
    const now = args.now ?? new Date();
    return db
      .select({ id: workspaceInvitations.id })
      .from(workspaceInvitations)
      .where(
        and(
          eq(workspaceInvitations.workspaceId, args.workspaceId),
          isNull(workspaceInvitations.acceptedAt),
          isNull(workspaceInvitations.revokedAt),
          gt(workspaceInvitations.expiresAt, now),
          sql`${workspaceInvitations.eventGrants} @> ${JSON.stringify([
            { roleId: args.roleId },
          ])}::jsonb`,
        ),
      )
      .limit(1)
      .then((rows) => rows.length > 0);
  },

  /** Lists invitations for a workspace; excludes accepted and revoked rows by default. */
  listForWorkspace: (options: {
    workspaceId: string;
    includeAccepted?: boolean;
    includeRevoked?: boolean;
  }): Promise<WorkspaceInvitation[]> => {
    const {
      workspaceId,
      includeAccepted = false,
      includeRevoked = false,
    } = options;
    const filters = [eq(workspaceInvitations.workspaceId, workspaceId)];
    if (!includeAccepted) filters.push(isNull(workspaceInvitations.acceptedAt));
    if (!includeRevoked) filters.push(isNull(workspaceInvitations.revokedAt));
    return db
      .select()
      .from(workspaceInvitations)
      .where(and(...filters))
      .orderBy(desc(workspaceInvitations.createdAt));
  },
});

const normalizeConnectionFirst = (first: number): number =>
  Math.min(Math.max(first, 1), 100);

const encodeOffsetCursor = (offset: number): string =>
  Buffer.from(JSON.stringify({ o: offset }), "utf8").toString("base64url");

const decodeOffsetCursor = (cursor: string | null): number => {
  if (!cursor) return 0;
  try {
    const decoded = JSON.parse(
      Buffer.from(cursor, "base64url").toString("utf8"),
    ) as { o?: unknown };
    return typeof decoded.o === "number" &&
      Number.isFinite(decoded.o) &&
      decoded.o >= 0
      ? Math.floor(decoded.o)
      : 0;
  } catch {
    return 0;
  }
};
