import type { MutationResolvers } from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import { requireAuth } from "@/core/graphql/guards";
import {
  assertEventEditable,
  assertEventExists,
} from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { recordTemplateAssignmentCleared } from "../../activity";
import { fromGqlTemplateType } from "../../helpers/graphql-enums";

export const clearTemplateAssignmentResolver: NonNullable<
  MutationResolvers["clearTemplateAssignment"]
> = async (_parent, { eventId, templateType, guestlistId, segmentId }, ctx) => {
  requireAuth(ctx);
  const event = await ctx.repos.events.findById(eventId);
  assertEventExists(event);
  const access = await requireEventPermission(ctx, {
    workspaceId: event.workspaceId,
    eventId,
    requiredKey: "event.templates.manage",
  });
  assertEventEditable(event);

  if (fromGqlTemplateType(templateType) !== "briefing_page") {
    throw new ApiError(
      "INVALID_INPUT",
      "Only briefing_page assignments are supported",
      { path: ["templateType"] },
    );
  }
  if (segmentId != null) {
    throw new ApiError(
      "INVALID_INPUT",
      "Segment assignments are not available yet",
      { path: ["segmentId"] },
    );
  }
  if (guestlistId == null) {
    throw new ApiError("INVALID_INPUT", "A guestlist is required", {
      path: ["guestlistId"],
    });
  }

  const cleared = await ctx.db.transaction(async ({ repos }) => {
    const row = await repos.templateAssignments.deleteAssignmentBySlot({
      workspaceId: event.workspaceId,
      eventId,
      templateType: "briefing_page",
      guestlistId,
      segmentId: null,
    });
    if (row) {
      const guestlist = await repos.guestlists.findById(guestlistId);
      await recordTemplateAssignmentCleared(repos, {
        workspaceId: event.workspaceId,
        eventId,
        actorUserId: access.membership.userId,
        assignment: row,
        guestlistName: guestlist?.name ?? null,
      });
    }
    return row;
  });

  return cleared !== null;
};
