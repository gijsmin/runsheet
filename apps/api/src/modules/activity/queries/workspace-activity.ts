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
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Lists workspace and authorized event-scoped activity rows for a workspace. */
export const workspaceActivityResolver: NonNullable<
  QueryResolvers["workspaceActivity"]
> = async (_parent, args, ctx): Promise<ActivityConnectionResult> => {
  // Authorize before parsing/validating input so a non-member never learns
  // whether their filter/cursor was well-formed (no INVALID_INPUT info-leak).
  const access = await requireWorkspacePermission(
    ctx,
    args.workspaceId,
    "activity.view",
  );
  const first = parseActivityConnectionFirst(args.first);
  const cursor = parseActivityConnectionCursor(args.after);
  const { filter, includeEventScoped } = parseFilter(args.filter);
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
  // Validate before querying: `actor_user_id` is a uuid column, so a non-UUID
  // value would surface as a DB cast error (500) instead of a clean 400.
  if (actorUserIds?.some((id) => !UUID_PATTERN.test(id))) {
    throw new ApiError("INVALID_INPUT", "Invalid actor filter id");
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
