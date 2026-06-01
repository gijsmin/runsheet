import { ApiError } from "@/core/errors/api-error";
import type { GraphQLContext } from "@/core/graphql/context";
import {
  type AuthenticatedGraphQLContext,
  requireAuth,
} from "@/core/graphql/guards";
import {
  type MembershipAccess,
  resolveGraphQLMembershipAccess,
  resolveMembershipAccess,
} from "@/modules/workspaces/members/access";
import { hasEventPermission } from "./event-permission-union";
import { loadEventMembershipPermissions } from "./load-event-membership-permissions";

type ResolvedEventAccess = {
  access: MembershipAccess | null;
  /**
   * On the loader path this is the precomputed workspace∪event union; on the
   * repo path it is the event-membership-only set (union with
   * `access.permissionKeys` via `hasEventPermission`).
   */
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
  const access = ctx.loaders
    ? await resolveGraphQLMembershipAccess(ctx, ctx.user.id, args.workspaceId)
    : await resolveMembershipAccess(ctx.repos, ctx.user.id, args.workspaceId);
  if (!access) return { access: null, eventPermissions: new Set<string>() };

  const eventPermissions = ctx.loaders
    ? await ctx.loaders.eventPermissions.load({
        userId: ctx.user.id,
        eventId: args.eventId,
      })
    : await loadEventMembershipPermissions(
        ctx.repos,
        args.workspaceId,
        access.membership.id,
        args.eventId,
      );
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
  // Loader path already unions workspace∪event; repo path is event-only, so
  // union with the workspace-role keys to mirror `hasEventPermission`.
  return ctx.loaders
    ? new Set<string>(eventPermissions)
    : new Set<string>([...access.permissionKeys, ...eventPermissions]);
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

  if (
    !hasEventPermission(
      access.permissionKeys,
      eventPermissions,
      args.requiredKey,
    )
  ) {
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
