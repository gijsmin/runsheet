import type { QueryResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { renderAttendeeTemplate } from "@/modules/briefing/render/preview";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { loadVisibleTemplate } from "../helpers/access";

/**
 * Internal "preview as attendee" for an attendee-context template
 * (`briefing_page` or `attendee_email`) (spec 0031 /
 * docs/domains/template-rendering.md §Preview). Renders the selected template for
 * the selected attendee through the production `renderTemplate` path, returning a
 * typed status, the resolved render model (the external renderer's contract), the
 * resolved email subject (email types), and a member-friendly message. Never
 * throws on bad input — every failure maps to a status the dashboard can present.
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
      subject: null,
      message: "This template no longer exists or has been removed.",
    };
  }
  await requireEventPermission(ctx, {
    workspaceId: loaded.template.workspaceId,
    eventId: loaded.template.eventId,
    requiredKey: "event.view",
  });

  // Only attendee-context types are renderable today. Order surfaces stay
  // unsupported until their render path exists.
  const { type } = loaded.template;
  if (type !== "briefing_page" && type !== "attendee_email") {
    return {
      status: "UNSUPPORTED_TYPE",
      model: null,
      subject: null,
      message:
        "Preview as attendee is only available for briefing pages and attendee emails.",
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
      subject: null,
      message: "We couldn't find that attendee for this event.",
    };
  }

  const result = await renderAttendeeTemplate(
    { repos: ctx.repos, storage: ctx.storage },
    { template: loaded.template, attendee },
  );

  switch (result.status) {
    case "ok":
      return {
        status: "OK",
        model: result.model,
        subject: result.subject ?? null,
        message: null,
      };
    case "missing_required_block":
      return {
        status: "MISSING_REQUIRED_BLOCK",
        model: null,
        subject: null,
        message:
          "This template can't be previewed yet — a required section is missing. Add it and try again.",
      };
    case "missing_subject":
      return {
        status: "MISSING_SUBJECT",
        model: null,
        subject: null,
        message: "This email needs a subject before it can be previewed.",
      };
    case "invalid_content":
      return {
        status: "INVALID_CONTENT",
        model: null,
        subject: null,
        message:
          "This template can't be previewed because some of its content isn't allowed for this template type.",
      };
    default:
      return {
        status: "UNAVAILABLE",
        model: null,
        subject: null,
        message:
          "This template can't be previewed right now. Please try again.",
      };
  }
};
