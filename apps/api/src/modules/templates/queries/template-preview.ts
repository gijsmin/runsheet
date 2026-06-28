import type { QueryResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { renderBriefingPreview } from "@/modules/briefing/render/preview";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { loadVisibleTemplate } from "../helpers/access";

/**
 * Internal "preview as attendee" for a `briefing_page` template (spec 0031 /
 * docs/domains/template-rendering.md §Preview). Renders the selected template for
 * the selected attendee through the production `renderTemplate` path, returning a
 * typed status + the resolved render model (the external briefing renderer's
 * contract) + a member-friendly message. Never throws on bad input — every
 * failure maps to a status the dashboard can present.
 */
export const templatePreviewResolver: NonNullable<
  QueryResolvers["templatePreview"]
> = async (_parent, { templateId, attendeeId }, ctx) => {
  requireAuth(ctx);

  const loaded = await loadVisibleTemplate(ctx, templateId);
  if (!loaded) {
    return {
      status: "TEMPLATE_NOT_FOUND",
      model: null,
      message: "This template no longer exists or has been removed.",
    };
  }
  await requireEventPermission(ctx, {
    workspaceId: loaded.template.workspaceId,
    eventId: loaded.template.eventId,
    requiredKey: "event.view",
  });

  if (loaded.template.type !== "briefing_page") {
    return {
      status: "UNSUPPORTED_TYPE",
      model: null,
      message: "Preview as attendee is only available for briefing pages.",
    };
  }

  const attendee = await ctx.repos.attendees.findById(attendeeId);
  if (
    !attendee ||
    attendee.deletedAt !== null ||
    attendee.eventId !== loaded.template.eventId
  ) {
    return {
      status: "ATTENDEE_NOT_FOUND",
      model: null,
      message: "We couldn't find that attendee for this event.",
    };
  }

  const result = await renderBriefingPreview(
    { repos: ctx.repos, storage: ctx.storage },
    { template: loaded.template, attendee },
  );

  switch (result.status) {
    case "ok":
      return { status: "OK", model: result.model, message: null };
    case "missing_required_block":
      return {
        status: "MISSING_REQUIRED_BLOCK",
        model: null,
        message:
          "This template can't be previewed yet — a required section is missing. Add it and try again.",
      };
    case "invalid_content":
      return {
        status: "INVALID_CONTENT",
        model: null,
        message:
          "This template can't be previewed because some content isn't allowed for a briefing page.",
      };
    default:
      return {
        status: "UNAVAILABLE",
        model: null,
        message:
          "This briefing can't be previewed right now. Please try again.",
      };
  }
};
