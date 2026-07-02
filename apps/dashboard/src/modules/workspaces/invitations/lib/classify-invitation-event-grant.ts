export type InvitationEventGrantStaleness =
  | { kind: "valid" }
  | { kind: "stale-event-deleted" }
  | { kind: "stale-event-archived" }
  | { kind: "stale-role-deleted" };

type EventLike = {
  status?: string | null;
  archivedAt?: string | Date | null;
  deletedAt?: string | Date | null;
};

type RoleLike = {
  isDeleted?: boolean | null;
  deletedAt?: string | Date | null;
};

type GrantLike = {
  event: EventLike;
  role: RoleLike;
};

const isArchivedEvent = (event: EventLike): boolean =>
  event.status === "ARCHIVED" || event.archivedAt != null;

const isDeletedEvent = (event: EventLike): boolean => event.deletedAt != null;

const isDeletedRole = (role: RoleLike): boolean =>
  role.isDeleted === true || role.deletedAt != null;

/**
 * Classifies a pending invitation event grant. Precedence when multiple
 * conditions hold: event-deleted > event-archived > role-deleted.
 */
export const classifyInvitationEventGrant = (
  grant: GrantLike,
): InvitationEventGrantStaleness => {
  if (isDeletedEvent(grant.event)) return { kind: "stale-event-deleted" };
  if (isArchivedEvent(grant.event)) return { kind: "stale-event-archived" };
  if (isDeletedRole(grant.role)) return { kind: "stale-role-deleted" };
  return { kind: "valid" };
};

type IdentifiedGrant = {
  event: EventLike & { id: string };
  role: RoleLike & { id: string };
};

/**
 * Reduces invitation event grants to the non-stale ones as bare
 * `{ eventId, roleId }`. Stale grants (deleted/archived event, deleted role) are
 * dropped so the drawer's revoke-and-resend full-replacement payload never
 * re-submits a grant the backend validator would reject (which would fail the
 * whole resend). Order is preserved.
 */
export const filterNonStaleGrants = (
  grants: readonly IdentifiedGrant[],
): { eventId: string; roleId: string }[] =>
  grants
    .filter((grant) => classifyInvitationEventGrant(grant).kind === "valid")
    .map((grant) => ({ eventId: grant.event.id, roleId: grant.role.id }));
