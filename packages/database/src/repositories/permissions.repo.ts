import { and, eq, inArray, isNull, or } from "drizzle-orm";
import { eventMemberships } from "../schema/event-memberships";
import { events } from "../schema/events";
import { roles } from "../schema/roles";
import { workspaceMemberships } from "../schema/workspace-memberships";
import { workspaces } from "../schema/workspaces";
import type { DbClient } from "../types";

export type WorkspacePermissionsPair = {
  userId: string;
  workspaceId: string;
};

export type EventPermissionsPair = {
  userId: string;
  eventId: string;
};

export type PermissionsRepository = ReturnType<
  typeof createPermissionsRepository
>;

/**
 * Repository for computing effective access permissions.
 * Permission union semantics follow the stacked-role rule from
 * `docs/domains/users-roles-and-permissions.md` (workspace role ∪ event
 * memberships' role permissions).
 */
export const createPermissionsRepository = (db: DbClient) => {
  /** Effective workspace-role permission keys; empty when no active membership. */
  const workspacePermissions = async ({
    userId,
    workspaceId,
  }: WorkspacePermissionsPair): Promise<string[]> => {
    const rows = await db
      .select({ permissions: roles.permissions })
      .from(workspaceMemberships)
      .innerJoin(roles, eq(roles.id, workspaceMemberships.roleId))
      .innerJoin(
        workspaces,
        eq(workspaces.id, workspaceMemberships.workspaceId),
      )
      .where(
        and(
          eq(workspaceMemberships.userId, userId),
          eq(workspaceMemberships.workspaceId, workspaceId),
          eq(workspaceMemberships.status, "active"),
          isNull(roles.deletedAt),
          isNull(workspaces.deactivatedAt),
        ),
      )
      .limit(1);
    return rows[0]?.permissions ?? [];
  };

  /** Batched `workspacePermissions`. Returned map always contains an entry for every input pair (possibly empty). */
  const workspacePermissionsBatch = async ({
    pairs,
  }: {
    pairs: ReadonlyArray<WorkspacePermissionsPair>;
  }): Promise<Map<string, string[]>> => {
    const out = new Map<string, string[]>();
    for (const p of pairs) out.set(`${p.userId}:${p.workspaceId}`, []);
    if (pairs.length === 0) return out;

    const orFilters = pairs.map((p) =>
      and(
        eq(workspaceMemberships.userId, p.userId),
        eq(workspaceMemberships.workspaceId, p.workspaceId),
      ),
    );
    const rows = await db
      .select({
        userId: workspaceMemberships.userId,
        workspaceId: workspaceMemberships.workspaceId,
        permissions: roles.permissions,
      })
      .from(workspaceMemberships)
      .innerJoin(roles, eq(roles.id, workspaceMemberships.roleId))
      .innerJoin(
        workspaces,
        eq(workspaces.id, workspaceMemberships.workspaceId),
      )
      .where(
        and(
          eq(workspaceMemberships.status, "active"),
          isNull(roles.deletedAt),
          isNull(workspaces.deactivatedAt),
          or(...orFilters),
        ),
      );
    for (const r of rows) {
      out.set(`${r.userId}:${r.workspaceId}`, r.permissions ?? []);
    }
    return out;
  };

  /** Union of workspace-role + event-membership-role permission keys; empty when the user is not a workspace member. */
  const eventPermissions = async ({
    userId,
    eventId,
  }: EventPermissionsPair): Promise<string[]> => {
    const ev = await db
      .select({ workspaceId: events.workspaceId })
      .from(events)
      .innerJoin(workspaces, eq(workspaces.id, events.workspaceId))
      .where(and(eq(events.id, eventId), isNull(workspaces.deactivatedAt)))
      .limit(1);
    const workspaceId = ev[0]?.workspaceId;
    if (!workspaceId) return [];

    const wsRows = await db
      .select({
        membershipId: workspaceMemberships.id,
        permissions: roles.permissions,
      })
      .from(workspaceMemberships)
      .innerJoin(roles, eq(roles.id, workspaceMemberships.roleId))
      .where(
        and(
          eq(workspaceMemberships.userId, userId),
          eq(workspaceMemberships.workspaceId, workspaceId),
          eq(workspaceMemberships.status, "active"),
          isNull(roles.deletedAt),
        ),
      )
      .limit(1);
    const ws = wsRows[0];
    if (!ws) return [];

    const result = new Set<string>(ws.permissions ?? []);
    const eventPermRows = await db
      .select({ permissions: roles.permissions })
      .from(eventMemberships)
      .innerJoin(roles, eq(roles.id, eventMemberships.roleId))
      .where(
        and(
          eq(eventMemberships.workspaceMembershipId, ws.membershipId),
          eq(eventMemberships.eventId, eventId),
          isNull(roles.deletedAt),
        ),
      );
    for (const r of eventPermRows) {
      for (const p of r.permissions ?? []) result.add(p);
    }
    return [...result];
  };

  /** Batched `eventPermissions`. Returned map always contains an entry for every input pair (possibly empty). */
  const eventPermissionsBatch = async ({
    pairs,
  }: {
    pairs: ReadonlyArray<EventPermissionsPair>;
  }): Promise<Map<string, string[]>> => {
    const out = new Map<string, string[]>();
    for (const p of pairs) out.set(`${p.userId}:${p.eventId}`, []);
    if (pairs.length === 0) return out;

    // Step 1: event_id → workspace_id
    const eventIds = [...new Set(pairs.map((p) => p.eventId))];
    const eventRows = await db
      .select({ id: events.id, workspaceId: events.workspaceId })
      .from(events)
      .innerJoin(workspaces, eq(workspaces.id, events.workspaceId))
      .where(
        and(inArray(events.id, eventIds), isNull(workspaces.deactivatedAt)),
      );
    const workspaceByEvent = new Map<string, string>();
    for (const r of eventRows) workspaceByEvent.set(r.id, r.workspaceId);

    // Step 2: (userId, workspaceId) → { membershipId, workspace permissions }
    const wsPairs = new Map<string, WorkspacePermissionsPair>();
    for (const p of pairs) {
      const ws = workspaceByEvent.get(p.eventId);
      if (!ws) continue;
      wsPairs.set(`${p.userId}:${ws}`, { userId: p.userId, workspaceId: ws });
    }
    const wsPairArr = [...wsPairs.values()];
    if (wsPairArr.length === 0) return out;

    const orFilters = wsPairArr.map((p) =>
      and(
        eq(workspaceMemberships.userId, p.userId),
        eq(workspaceMemberships.workspaceId, p.workspaceId),
      ),
    );
    const wsRows = await db
      .select({
        userId: workspaceMemberships.userId,
        workspaceId: workspaceMemberships.workspaceId,
        membershipId: workspaceMemberships.id,
        permissions: roles.permissions,
      })
      .from(workspaceMemberships)
      .innerJoin(roles, eq(roles.id, workspaceMemberships.roleId))
      .innerJoin(
        workspaces,
        eq(workspaces.id, workspaceMemberships.workspaceId),
      )
      .where(
        and(
          eq(workspaceMemberships.status, "active"),
          isNull(roles.deletedAt),
          isNull(workspaces.deactivatedAt),
          or(...orFilters),
        ),
      );
    const wsByPair = new Map<
      string,
      { membershipId: string; permissions: string[] }
    >();
    for (const r of wsRows) {
      wsByPair.set(`${r.userId}:${r.workspaceId}`, {
        membershipId: r.membershipId,
        permissions: r.permissions ?? [],
      });
    }

    // Step 3: event-membership permissions for the (membership, event) pairs
    const emPairs: Array<{ membershipId: string; eventId: string }> = [];
    for (const p of pairs) {
      const ws = workspaceByEvent.get(p.eventId);
      if (!ws) continue;
      const wsEntry = wsByPair.get(`${p.userId}:${ws}`);
      if (!wsEntry) continue;
      emPairs.push({ membershipId: wsEntry.membershipId, eventId: p.eventId });
    }

    const eventPermByPair = new Map<string, Set<string>>();
    if (emPairs.length > 0) {
      const emOr = emPairs.map((pair) =>
        and(
          eq(eventMemberships.workspaceMembershipId, pair.membershipId),
          eq(eventMemberships.eventId, pair.eventId),
        ),
      );
      const emRows = await db
        .select({
          membershipId: eventMemberships.workspaceMembershipId,
          eventId: eventMemberships.eventId,
          permissions: roles.permissions,
        })
        .from(eventMemberships)
        .innerJoin(roles, eq(roles.id, eventMemberships.roleId))
        .where(and(isNull(roles.deletedAt), or(...emOr)));
      for (const r of emRows) {
        const key = `${r.membershipId}:${r.eventId}`;
        const set = eventPermByPair.get(key) ?? new Set<string>();
        for (const p of r.permissions ?? []) set.add(p);
        eventPermByPair.set(key, set);
      }
    }

    // Step 4: compose per-pair union
    for (const p of pairs) {
      const ws = workspaceByEvent.get(p.eventId);
      if (!ws) continue;
      const wsEntry = wsByPair.get(`${p.userId}:${ws}`);
      if (!wsEntry) continue;
      const union = new Set<string>(wsEntry.permissions);
      const evKey = `${wsEntry.membershipId}:${p.eventId}`;
      const evSet = eventPermByPair.get(evKey);
      if (evSet) for (const k of evSet) union.add(k);
      out.set(`${p.userId}:${p.eventId}`, [...union]);
    }
    return out;
  };

  return {
    workspacePermissions,
    workspacePermissionsBatch,
    eventPermissions,
    eventPermissionsBatch,
  };
};
