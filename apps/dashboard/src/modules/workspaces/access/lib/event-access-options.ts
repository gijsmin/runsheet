type EventRoleOption = {
  id: string;
};

type ExistingEventMembership = {
  id: string;
  event: { id: string };
  role: { id: string };
};

export const getGrantableRolesForEvent = <TRole extends EventRoleOption>(
  eventRoles: readonly TRole[],
  existingMemberships: readonly ExistingEventMembership[],
  eventId: string,
): TRole[] =>
  eventRoles.filter(
    (role) =>
      !existingMemberships.some(
        (membership) =>
          membership.event.id === eventId && membership.role.id === role.id,
      ),
  );

export const getRoleChangeOptionsForMembership = <
  TRole extends EventRoleOption,
>(
  eventRoles: readonly TRole[],
  existingMemberships: readonly ExistingEventMembership[],
  membership: ExistingEventMembership,
): TRole[] =>
  eventRoles.filter(
    (role) =>
      role.id === membership.role.id ||
      !existingMemberships.some(
        (otherMembership) =>
          otherMembership.id !== membership.id &&
          otherMembership.event.id === membership.event.id &&
          otherMembership.role.id === role.id,
      ),
  );
