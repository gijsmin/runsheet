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

const isDateLike = (value: unknown): boolean =>
  value !== null && value !== undefined && value !== false;

const isArchivedEvent = (event: EventLike): boolean => {
  if (typeof event.status === "string") {
    if (event.status === "ARCHIVED") return true;
    if (event.status === "archived") return true;
  }
  return isDateLike(event.archivedAt);
};

const isDeletedEvent = (event: EventLike): boolean =>
  isDateLike(event.deletedAt);

const isDeletedRole = (role: RoleLike): boolean => {
  if (role.isDeleted === true) return true;
  return isDateLike(role.deletedAt);
};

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
