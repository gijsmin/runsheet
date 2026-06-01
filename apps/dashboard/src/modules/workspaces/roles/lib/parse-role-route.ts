export type RolesDrawerRoute =
  | { kind: "list" }
  | { kind: "create" }
  | { kind: "duplicate"; sourceId: string }
  | {
      kind: "detail";
      roleId: string;
      tab: "overview" | "permissions" | "assigned-users";
    };

export type OpenRolesDrawerRoute = Exclude<RolesDrawerRoute, { kind: "list" }>;

const NEW_SEGMENT = "new";
const DUPLICATE_SEGMENT = "duplicate";
const PERMISSIONS_SEGMENT = "permissions";
const ASSIGNED_USERS_SEGMENT = "assigned-users";

/** Discriminates roles optional route params into supported drawer targets. */
export const parseRolesDrawerRoute = (args: {
  drawerSegment?: string | undefined;
  drawerDetailSegment?: string | undefined;
  drawerTabSegment?: string | undefined;
}): RolesDrawerRoute => {
  if (!args.drawerSegment) return { kind: "list" };

  if (args.drawerSegment === NEW_SEGMENT) {
    return args.drawerDetailSegment === undefined
      ? { kind: "create" }
      : { kind: "list" };
  }

  if (args.drawerTabSegment !== undefined) return { kind: "list" };

  if (args.drawerDetailSegment === DUPLICATE_SEGMENT) {
    return { kind: "duplicate", sourceId: args.drawerSegment };
  }
  if (args.drawerDetailSegment === PERMISSIONS_SEGMENT) {
    return {
      kind: "detail",
      roleId: args.drawerSegment,
      tab: "permissions",
    };
  }
  if (args.drawerDetailSegment === ASSIGNED_USERS_SEGMENT) {
    return {
      kind: "detail",
      roleId: args.drawerSegment,
      tab: "assigned-users",
    };
  }
  if (args.drawerDetailSegment === undefined) {
    return { kind: "detail", roleId: args.drawerSegment, tab: "overview" };
  }

  return { kind: "list" };
};
