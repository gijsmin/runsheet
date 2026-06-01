import { and, asc, count, eq, isNull, or } from "drizzle-orm";
import type { WorkspaceMembership } from "../../schema";
import { workspaceMemberships, workspaces } from "../../schema";
import type { DbClient } from "../../types";
import type {
  WorkspaceMembershipConnectionPage,
  WorkspaceRoleAssignmentKey,
} from "./types";

/** Builds role-assignment and owner-count workspace membership repository methods. */
export const createWorkspaceMembershipRoleAssignmentRepository = (
  db: DbClient,
) => ({
  /** Counts active memberships in a workspace that hold the caller-provided owner role id. */
  countActiveOwners: (params: {
    workspaceId: string;
    ownerRoleId: string;
  }): Promise<number> =>
    db
      .select({ value: count() })
      .from(workspaceMemberships)
      .where(
        and(
          eq(workspaceMemberships.workspaceId, params.workspaceId),
          eq(workspaceMemberships.roleId, params.ownerRoleId),
          eq(workspaceMemberships.status, "active"),
        ),
      )
      .then(([row]) => Number(row?.value ?? 0)),

  /** Lists active Owner memberships held by one user, with safe workspace labels for caller-facing recovery copy. */
  listActiveOwnerMembershipsByUser: (args: {
    userId: string;
    ownerRoleId: string;
  }): Promise<
    Array<{
      membership: WorkspaceMembership;
      workspace: { id: string; name: string; slug: string };
    }>
  > =>
    db
      .select({
        membership: workspaceMemberships,
        workspace: {
          id: workspaces.id,
          name: workspaces.name,
          slug: workspaces.slug,
        },
      })
      .from(workspaceMemberships)
      .innerJoin(
        workspaces,
        eq(workspaces.id, workspaceMemberships.workspaceId),
      )
      .where(
        and(
          eq(workspaceMemberships.userId, args.userId),
          eq(workspaceMemberships.roleId, args.ownerRoleId),
          eq(workspaceMemberships.status, "active"),
          isNull(workspaces.deactivatedAt),
        ),
      ),

  /** Counts active memberships in a workspace currently assigned to a role. */
  countActiveByRole: (args: {
    workspaceId: string;
    roleId: string;
  }): Promise<number> =>
    db
      .select({ value: count() })
      .from(workspaceMemberships)
      .where(
        and(
          eq(workspaceMemberships.workspaceId, args.workspaceId),
          eq(workspaceMemberships.roleId, args.roleId),
          eq(workspaceMemberships.status, "active"),
        ),
      )
      .then(([row]) => Number(row?.value ?? 0)),

  /** Counts active memberships for a batch of workspace/role pairs. */
  countByWorkspaceAndRoleKeys: async (args: {
    keys: readonly WorkspaceRoleAssignmentKey[];
  }): Promise<Map<string, number>> => {
    const counts = createRoleAssignmentCountMap(args.keys);
    if (args.keys.length === 0) return counts;

    const filters = args.keys.map((key) =>
      and(
        eq(workspaceMemberships.workspaceId, key.workspaceId),
        eq(workspaceMemberships.roleId, key.roleId),
      ),
    );

    const rows = await db
      .select({
        workspaceId: workspaceMemberships.workspaceId,
        roleId: workspaceMemberships.roleId,
        value: count(),
      })
      .from(workspaceMemberships)
      .where(and(eq(workspaceMemberships.status, "active"), or(...filters)))
      .groupBy(workspaceMemberships.workspaceId, workspaceMemberships.roleId);

    for (const row of rows) {
      counts.set(roleAssignmentKey(row), Number(row.value));
    }
    return counts;
  },

  /** Lists active workspace memberships assigned to a role using cursor paging. */
  listByWorkspaceAndRole: async (args: {
    workspaceId: string;
    roleId: string;
    first: number;
    after: string | null;
  }): Promise<WorkspaceMembershipConnectionPage> => {
    const first = normalizeConnectionFirst(args.first);
    const offset = decodeOffsetCursor(args.after);
    const [countRow] = await db
      .select({ value: count() })
      .from(workspaceMemberships)
      .where(
        and(
          eq(workspaceMemberships.workspaceId, args.workspaceId),
          eq(workspaceMemberships.roleId, args.roleId),
          eq(workspaceMemberships.status, "active"),
        ),
      );
    const totalCount = Number(countRow?.value ?? 0);
    const rows = await db
      .select()
      .from(workspaceMemberships)
      .where(
        and(
          eq(workspaceMemberships.workspaceId, args.workspaceId),
          eq(workspaceMemberships.roleId, args.roleId),
          eq(workspaceMemberships.status, "active"),
        ),
      )
      .orderBy(
        asc(workspaceMemberships.createdAt),
        asc(workspaceMemberships.id),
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

/** Builds a stable map key for workspace/role assignment counts. */
export const roleAssignmentKey = (key: WorkspaceRoleAssignmentKey): string =>
  `${key.workspaceId}:${key.roleId}`;

const createRoleAssignmentCountMap = (
  keys: readonly WorkspaceRoleAssignmentKey[],
): Map<string, number> =>
  new Map(keys.map((key) => [roleAssignmentKey(key), 0]));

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
