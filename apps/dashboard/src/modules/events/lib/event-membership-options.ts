type RoleOption = { id: string };

type MembershipRow = {
  id: string;
  workspaceMember: { id: string };
  role: { id: string };
};

type WorkspaceMemberOption = {
  id: string;
  status: string;
};

/** Event-scoped roles a given member does not already hold for this event. */
export const getRolesNotHeldByMember = <TRole extends RoleOption>(
  eventRoles: readonly TRole[],
  memberships: readonly MembershipRow[],
  workspaceMemberId: string,
): TRole[] =>
  eventRoles.filter(
    (role) =>
      !memberships.some(
        (membership) =>
          membership.workspaceMember.id === workspaceMemberId &&
          membership.role.id === role.id,
      ),
  );

/**
 * Role options for changing one membership's role: the current role plus any
 * role the same member does not already hold for this event (multiple distinct
 * event roles per member are allowed).
 */
export const getRoleChangeOptionsForMember = <TRole extends RoleOption>(
  eventRoles: readonly TRole[],
  memberships: readonly MembershipRow[],
  membership: MembershipRow,
): TRole[] =>
  eventRoles.filter(
    (role) =>
      role.id === membership.role.id ||
      !memberships.some(
        (other) =>
          other.id !== membership.id &&
          other.workspaceMember.id === membership.workspaceMember.id &&
          other.role.id === role.id,
      ),
  );

/** True when the member can still be granted at least one event role. */
export const memberHasGrantableRole = (
  eventRoles: readonly RoleOption[],
  memberships: readonly MembershipRow[],
  workspaceMemberId: string,
): boolean =>
  getRolesNotHeldByMember(eventRoles, memberships, workspaceMemberId).length >
  0;

/**
 * Active workspace members who can be added to this event — i.e. members that
 * still have at least one event role they do not already hold.
 */
export const getAddableMembers = <TMember extends WorkspaceMemberOption>(
  members: readonly TMember[],
  eventRoles: readonly RoleOption[],
  memberships: readonly MembershipRow[],
): TMember[] =>
  members.filter(
    (member) =>
      member.status === "ACTIVE" &&
      memberHasGrantableRole(eventRoles, memberships, member.id),
  );
