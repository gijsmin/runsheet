import type {
  QueryResolvers,
  WorkspaceActivityFilterInput,
} from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import {
  type ActivityConnectionResult,
  parseActivityConnectionCursor,
  parseActivityConnectionFirst,
  toActivityConnection,
} from "@/modules/activity/helpers/connection";
import { redactCustomFieldAuditForViewer } from "@/modules/activity/helpers/custom-field-audit-redaction";
import { resolveWorkspaceActivityEventScope } from "@/modules/activity/helpers/workspace-feed-access";
import type { WorkspaceActivityFeedFilter } from "@/modules/activity/helpers/workspace-feed-query";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";

const MAX_ACTOR_FILTER_VALUES = 50;

/** Lists workspace and authorized event-scoped activity rows for a workspace. */
export const workspaceActivityResolver: NonNullable<
  QueryResolvers["workspaceActivity"]
> = async (_parent, args, ctx): Promise<ActivityConnectionResult> => {
  const first = parseActivityConnectionFirst(args.first);
  const cursor = parseActivityConnectionCursor(args.after);
  const { filter, includeEventScoped } = parseFilter(args.filter);
  const access = await requireWorkspacePermission(
    ctx,
    args.workspaceId,
    "activity.view",
  );
  const eventScope = includeEventScoped
    ? await resolveWorkspaceActivityEventScope(ctx.repos, {
        workspaceId: args.workspaceId,
        access,
      })
    : { includeAllWorkspaceEvents: false, accessibleEventIds: [] };

  const page = await ctx.repos.activityLog.listWorkspaceFeed({
    workspaceId: args.workspaceId,
    filter,
    cursor,
    limit: first,
    accessibleEventIds: eventScope.accessibleEventIds,
    includeAllWorkspaceEvents: eventScope.includeAllWorkspaceEvents,
  });

  // Redact custom-field values per the row's event (a workspace feed mixes
  // events the viewer may or may not have `guestlist.custom_fields.view` on).
  const rows = await redactCustomFieldAuditForViewer(
    ctx,
    args.workspaceId,
    page.rows,
  );

  return toActivityConnection({ ...page, rows });
};

const parseFilter = (
  filter: WorkspaceActivityFilterInput | null | undefined,
): {
  filter: WorkspaceActivityFeedFilter;
  includeEventScoped: boolean;
} => {
  const actorUserIds = filter?.actorUserIds ?? undefined;
  if (actorUserIds && actorUserIds.length > MAX_ACTOR_FILTER_VALUES) {
    throw new ApiError("INVALID_INPUT", "Too many actor filters");
  }

  const types = filter?.types
    ? filter.types.map((type) => {
        const trimmed = type.trim();
        if (trimmed.length === 0) {
          throw new ApiError("INVALID_INPUT", "Activity type is required");
        }
        return trimmed;
      })
    : undefined;
  const since = parseOptionalDate(filter?.since);
  const until = parseOptionalDate(filter?.until);
  if (since && until && since.getTime() >= until.getTime()) {
    throw new ApiError("INVALID_INPUT", "Invalid date range");
  }

  return {
    filter: {
      actorUserIds: actorUserIds ? [...actorUserIds] : undefined,
      types,
      since,
      until,
    },
    includeEventScoped: filter?.includeEventScoped === true,
  };
};

const parseOptionalDate = (
  value: Date | string | null | undefined,
): Date | undefined => {
  if (value === null || value === undefined) return undefined;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new ApiError("INVALID_INPUT", "Invalid DateTime");
  }
  return date;
};
