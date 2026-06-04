import type { QueryResolvers } from "@generated/resolvers";
import { assertFound } from "@/core/errors/assertions";
import { requireAuth } from "@/core/graphql/guards";
import {
  type ActivityConnectionResult,
  parseActivityConnectionCursor,
  parseActivityConnectionFirst,
  toActivityConnection,
} from "@/modules/activity/helpers/connection";
import { redactCustomFieldAuditForViewer } from "@/modules/activity/helpers/custom-field-audit-redaction";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { loadAttendee } from "../helpers/access";

/**
 * Lists the activity feed for a single attendee. Requires attendee visibility
 * plus BOTH `event.activity.view` and `attendee.activity.view` (event-scoped).
 * Soft-deleted attendees still surface their audit trail to authorized viewers.
 * Reuses the `ActivityConnection` keyset cursor; records nothing.
 */
export const attendeeActivityResolver: NonNullable<
  QueryResolvers["attendeeActivity"]
> = async (_parent, args, ctx): Promise<ActivityConnectionResult> => {
  requireAuth(ctx);

  const loaded = await loadAttendee(ctx, args.attendeeId, {
    includeDeleted: true,
  });
  assertFound(loaded, "Attendee not found");

  await requireEventPermission(ctx, {
    workspaceId: loaded.event.workspaceId,
    eventId: loaded.event.id,
    requiredKey: "attendee.view",
  });
  await requireEventPermission(ctx, {
    workspaceId: loaded.event.workspaceId,
    eventId: loaded.event.id,
    requiredKey: "event.activity.view",
  });
  await requireEventPermission(ctx, {
    workspaceId: loaded.event.workspaceId,
    eventId: loaded.event.id,
    requiredKey: "attendee.activity.view",
  });

  const first = parseActivityConnectionFirst(args.first);
  const cursor = parseActivityConnectionCursor(args.after);

  const page = await ctx.repos.activityLog.listTargetFeed({
    workspaceId: loaded.event.workspaceId,
    eventId: loaded.event.id,
    targetType: "attendee",
    targetId: loaded.attendee.id,
    limit: first,
    cursor,
  });

  // Custom-field value changes carry display values; redact them for viewers
  // without `guestlist.custom_fields.view`. Core name/email rows are untouched.
  const rows = await redactCustomFieldAuditForViewer(
    ctx,
    loaded.event.workspaceId,
    page.rows,
  );

  return toActivityConnection({ ...page, rows });
};
