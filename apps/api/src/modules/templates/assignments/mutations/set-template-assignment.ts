import type { MutationResolvers } from "@generated/resolvers";
import { setTemplateAssignmentInputSchema } from "@runsheet/validation";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import {
  assertEventEditable,
  assertEventExists,
} from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { recordTemplateAssignmentSet } from "../../activity";
import { assertSelectableBriefingTemplate } from "../../helpers/briefing";
import { toTemplateAssignmentParent } from "../mapper";

export const setTemplateAssignmentResolver: NonNullable<
  MutationResolvers["setTemplateAssignment"]
> = async (_parent, { eventId, input }, ctx) => {
  requireAuth(ctx);
  const event = await ctx.repos.events.findById(eventId);
  assertEventExists(event);
  const access = await requireEventPermission(ctx, {
    workspaceId: event.workspaceId,
    eventId,
    requiredKey: "event.templates.manage",
  });
  assertEventEditable(event);

  const parsed = parseInput(setTemplateAssignmentInputSchema, input);

  // Current assignments support guestlist-level briefing_page slots only.
  if (parsed.templateType !== "briefing_page") {
    throw new ApiError(
      "INVALID_INPUT",
      "Only briefing_page assignments are supported",
      { path: ["templateType"] },
    );
  }
  if (parsed.segmentId != null) {
    throw new ApiError(
      "INVALID_INPUT",
      "Segment assignments are not available yet",
      { path: ["segmentId"] },
    );
  }
  if (parsed.guestlistId == null) {
    throw new ApiError("INVALID_INPUT", "A guestlist is required", {
      path: ["guestlistId"],
    });
  }
  const guestlistId = parsed.guestlistId;

  const guestlist = await ctx.repos.guestlists.findById(guestlistId);
  if (
    !guestlist ||
    guestlist.deletedAt !== null ||
    guestlist.eventId !== eventId ||
    guestlist.workspaceId !== event.workspaceId
  ) {
    throw new ApiError("INVALID_INPUT", "Guestlist not found in this event", {
      path: ["guestlistId"],
    });
  }

  const templateId = parsed.templateId ?? null;
  const mode = templateId !== null ? "use_template" : "disabled";
  if (templateId !== null) {
    await assertSelectableBriefingTemplate(ctx.repos, { eventId, templateId });
  }

  const assignment = await ctx.db.transaction(async ({ repos }) => {
    const row = await repos.templateAssignments.upsertAssignmentBySlot({
      workspaceId: event.workspaceId,
      eventId,
      templateType: "briefing_page",
      guestlistId,
      segmentId: null,
      mode,
      templateId,
      actorUserId: access.membership.userId,
    });
    await recordTemplateAssignmentSet(repos, {
      workspaceId: event.workspaceId,
      eventId,
      actorUserId: access.membership.userId,
      assignment: row,
      guestlistName: guestlist.name,
    });
    return row;
  });

  return toTemplateAssignmentParent(assignment);
};
