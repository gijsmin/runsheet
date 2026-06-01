export type MembersDrawerRoute =
  | { kind: "list" }
  | {
      kind: "member";
      workspaceMembershipId: string;
      tab: "details" | "activity";
    }
  | { kind: "invitation"; invitationId: string; tab: "details" | "activity" };

export type OpenMembersDrawerRoute = Exclude<
  MembersDrawerRoute,
  { kind: "list" }
>;

const INVITATIONS_SEGMENT = "invitations";
const ACTIVITY_SEGMENT = "activity";

/** Discriminates members child route params into the supported drawer targets. */
export const parseMembersDrawerRoute = (args: {
  drawerSegment?: string | undefined;
  drawerDetailSegment?: string | undefined;
  drawerTabSegment?: string | undefined;
  workspaceMembershipId?: string | undefined;
  invitationId?: string | undefined;
  activity?: boolean | undefined;
}): MembersDrawerRoute => {
  if (args.drawerSegment !== undefined) {
    return parseDrawerSegments({
      drawerSegment: args.drawerSegment,
      drawerDetailSegment: args.drawerDetailSegment,
      drawerTabSegment: args.drawerTabSegment,
    });
  }
  if (args.workspaceMembershipId) {
    return {
      kind: "member",
      workspaceMembershipId: args.workspaceMembershipId,
      tab: args.activity ? "activity" : "details",
    };
  }
  if (args.invitationId) {
    return {
      kind: "invitation",
      invitationId: args.invitationId,
      tab: args.activity ? "activity" : "details",
    };
  }
  return { kind: "list" };
};

const parseDrawerSegments = (args: {
  drawerSegment: string;
  drawerDetailSegment?: string | undefined;
  drawerTabSegment?: string | undefined;
}): MembersDrawerRoute => {
  if (args.drawerSegment === INVITATIONS_SEGMENT) {
    if (!args.drawerDetailSegment) return { kind: "list" };
    if (
      args.drawerTabSegment !== undefined &&
      args.drawerTabSegment !== ACTIVITY_SEGMENT
    ) {
      return { kind: "list" };
    }
    return {
      kind: "invitation",
      invitationId: args.drawerDetailSegment,
      tab: args.drawerTabSegment === ACTIVITY_SEGMENT ? "activity" : "details",
    };
  }

  if (args.drawerDetailSegment === undefined) {
    return {
      kind: "member",
      workspaceMembershipId: args.drawerSegment,
      tab: "details",
    };
  }
  if (
    args.drawerDetailSegment === ACTIVITY_SEGMENT &&
    args.drawerTabSegment === undefined
  ) {
    return {
      kind: "member",
      workspaceMembershipId: args.drawerSegment,
      tab: "activity",
    };
  }
  return { kind: "list" };
};
