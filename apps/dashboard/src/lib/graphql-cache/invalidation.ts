import type { Cache } from "@urql/exchange-graphcache";

/** Invalidates every cached variant of a top-level Query field so the next read
 * refetches with fresh data. Used by list-affecting mutations so graphcache
 * evicts each field entry regardless of variables. */
export const invalidateQueryField = (cache: Cache, fieldName: string): void => {
  cache
    .inspectFields("Query")
    .filter((field) => field.fieldName === fieldName)
    .forEach((field) => {
      cache.invalidate("Query", field.fieldName, field.arguments ?? undefined);
    });
};

export const invalidateEntityFieldVariants = (
  cache: Cache,
  entityKey: string,
  fieldName: string,
): void => {
  cache
    .inspectFields(entityKey)
    .filter((field) => field.fieldName === fieldName)
    .forEach((field) => {
      cache.invalidate(
        entityKey,
        field.fieldName,
        field.arguments ?? undefined,
      );
    });
};

export const invalidateWorkspaceActivity = (cache: Cache): void => {
  invalidateQueryField(cache, "workspaceActivity");
};

type RoleAssignmentFieldName =
  | "assignedMembers"
  | "assignedEventMemberships"
  | "assignedInvitations";

export const invalidateRoleAssignmentSurface = (
  cache: Cache,
  roleId: string | null,
  assignmentFieldNames: readonly RoleAssignmentFieldName[],
): void => {
  if (!roleId) return;
  const roleKey = cache.keyOfEntity({ __typename: "Role", id: roleId });
  if (!roleKey) return;
  cache.invalidate(roleKey, "assignedMemberCount");
  assignmentFieldNames.forEach((assignmentFieldName) => {
    invalidateEntityFieldVariants(cache, roleKey, assignmentFieldName);
  });
};

export const invalidateRoleQueries = (cache: Cache): void => {
  invalidateQueryField(cache, "role");
};

/**
 * Invalidates the attendee list surface for the event owning the attendee
 * returned by a mutation. The list hook accumulates rows in local state and
 * re-fetches via `network-only`, but the cached `Event.attendees(...)` field
 * carries server-computed `totalCount`/`groupCounts` that a single returned
 * `Attendee!` cannot patch. The returned attendee entity itself is patched in
 * place by graphcache normalization.
 */
export const invalidateAttendeeSurface = (
  cache: Cache,
  result: unknown,
  mutationField: string,
): void => {
  const attendee = objectValue(objectValue(result)?.[mutationField]);
  const eventId = stringValue(objectValue(attendee?.event)?.id);
  if (eventId) {
    const eventKey = cache.keyOfEntity({ __typename: "Event", id: eventId });
    if (eventKey) invalidateEntityFieldVariants(cache, eventKey, "attendees");
  }
  invalidateQueryField(cache, "attendeeActivity");
  invalidateQueryField(cache, "attendeeByDisplayNumber");
};

export const stringValue = (value: unknown): string | null =>
  typeof value === "string" && value.length > 0 ? value : null;

const isObjectRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object";

export const objectValue = (value: unknown): Record<string, unknown> | null =>
  isObjectRecord(value) ? value : null;
