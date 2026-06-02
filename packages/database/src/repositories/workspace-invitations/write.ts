import { and, eq, gt, isNull } from "drizzle-orm";
import { throwRepoInvariant } from "../../errors";
import {
  type WorkspaceInvitation,
  workspaceInvitations,
} from "../../schema/workspace-invitations";
import type { DbClient } from "../../types";
import type { CreateInvitationInput } from "./types";

export const createWorkspaceInvitationWriteRepository = (db: DbClient) => ({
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
});
