import { and, asc, count, eq, gt, isNull } from "drizzle-orm";
import {
  decodeOffsetCursor,
  encodeOffsetCursor,
  normalizeConnectionFirst,
} from "../../cursor";
import { workspaceInvitations } from "../../schema/workspace-invitations";
import type { DbClient } from "../../types";
import type { WorkspaceInvitationConnectionPage } from "./types";

export const createWorkspaceInvitationConnectionRepository = (
  db: DbClient,
) => ({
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
});
