import type { EventMembership } from "@runsheet/database";

/**
 * Parent shape passed from event-membership query/mutation resolvers to the
 * `EventMembership` field resolvers. Relation ids are hydrated via DataLoaders
 * or repos in `fields.ts`.
 */
export type EventMembershipParent = {
  id: string;
  workspaceId: string;
  eventId: string;
  workspaceMembershipId: string;
  roleId: string;
  createdById: string | null;
  createdAt: Date;
  updatedAt: Date;
};

/** Maps an event-membership DB row to its GraphQL parent shape. */
export const toEventMembershipParent = (
  row: EventMembership,
): EventMembershipParent => ({
  id: row.id,
  workspaceId: row.workspaceId,
  eventId: row.eventId,
  workspaceMembershipId: row.workspaceMembershipId,
  roleId: row.roleId,
  createdById: row.createdBy,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});
