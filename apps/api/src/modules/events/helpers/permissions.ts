import { ApiError } from "@/core/errors/api-error";
import type { GraphQLContext } from "@/core/graphql/context";
import {
  type AuthenticatedGraphQLContext,
  requireAuth,
} from "@/core/graphql/guards";
import {
  type MembershipAccess,
  resolveGraphQLMembershipAccess,
} from "@/modules/workspaces/members/access";

type ResolvedEventAccess = {
  access: MembershipAccess | null;
  /** Precomputed workspace-role ∪ event-membership-role permission union. */
  eventPermissions: ReadonlySet<string>;
};

/**
 * Resolves workspace membership and the event permission set for a target event
 * without throwing for non-members. Returns `access: null` and an empty set
 * when the caller is not a workspace member; still propagates the
 * NOT_FOUND/INTERNAL errors the access resolver raises for missing/deactivated
 * workspaces or unresolvable roles.
 */
const resolveEventAccess = async (
  ctx: AuthenticatedGraphQLContext,
  args: { workspaceId: string; eventId: string },
): Promise<ResolvedEventAccess> => {
  const access = await resolveGraphQLMembershipAccess(
    ctx,
    ctx.user.id,
    args.workspaceId,
  );
  if (!access) return { access: null, eventPermissions: new Set<string>() };

  const eventPermissions = await ctx.loaders.eventPermissions.load({
    userId: ctx.user.id,
    eventId: args.eventId,
  });
  return { access, eventPermissions };
};

/**
 * Resolves the unioned workspace/event permission set for a target event
 * without throwing for forbidden/non-member callers. Used by not-found-safe
 * resolvers (e.g. `eventBySlug`) that must return `null` rather than `FORBIDDEN`.
 */
export const resolveEventPermissions = async (
  ctx: GraphQLContext,
  args: { workspaceId: string; eventId: string },
): Promise<Set<string>> => {
  requireAuth(ctx);
  const { access, eventPermissions } = await resolveEventAccess(ctx, args);
  if (!access) return new Set<string>();
  return new Set<string>(eventPermissions);
};

/**
 * Resolves workspace access and asserts the unioned workspace/event permission
 * for a target event. Throws `FORBIDDEN` when the caller is not a workspace
 * member or when the required key is granted by neither the workspace role nor
 * any event-membership role.
 */
export const requireEventPermission = async (
  ctx: GraphQLContext,
  args: {
    workspaceId: string;
    eventId: string;
    requiredKey: string;
  },
): Promise<MembershipAccess> => {
  requireAuth(ctx);

  const { access, eventPermissions } = await resolveEventAccess(ctx, args);
  if (!access) {
    throw new ApiError("FORBIDDEN", "Not a member of this workspace");
  }

  if (!eventPermissions.has(args.requiredKey)) {
    throw new ApiError("FORBIDDEN", "Missing permission", {
      details: { permission: args.requiredKey },
    });
  }
  return access;
};

/** Requires Settings -> General write authority: settings management plus the concrete write permission. */
export const requireEventSettingsWritePermission = async (
  ctx: GraphQLContext,
  args: {
    workspaceId: string;
    eventId: string;
    writePermission: string;
  },
): Promise<MembershipAccess> => {
  const access = await requireEventPermission(ctx, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    requiredKey: args.writePermission,
  });
  await requireEventPermission(ctx, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    requiredKey: "event.settings.manage",
  });
  return access;
};
