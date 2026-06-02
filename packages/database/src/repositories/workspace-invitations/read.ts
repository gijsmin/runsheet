import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import {
  type WorkspaceInvitation,
  workspaceInvitations,
} from "../../schema/workspace-invitations";
import type { DbClient } from "../../types";

export const createWorkspaceInvitationReadRepository = (db: DbClient) => ({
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
