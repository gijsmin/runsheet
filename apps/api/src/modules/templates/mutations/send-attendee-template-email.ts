import type { MutationResolvers } from "@generated/resolvers";
import { env } from "@/app/config";
import { requireAuth } from "@/core/graphql/guards";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { loadVisibleTemplate } from "../helpers/access";
import { renderAndEnqueueAttendeeEmail } from "../send-attendee-email";

/**
 * Internal "send to attendee" for an `attendee_email` template (spec 0031 /
 * docs/domains/template-rendering.md). Renders the template for the selected
 * attendee through the production path and queues it via the existing email
 * outbox. Server-managed action URL only; never relies on an author href. Returns
 * a typed status the dashboard can present — only permission denial throws.
 */
export const sendAttendeeTemplateEmailResolver: NonNullable<
  MutationResolvers["sendAttendeeTemplateEmail"]
> = async (_parent, { templateId, attendeeId }, ctx) => {
  requireAuth(ctx);

  const loaded = await loadVisibleTemplate(ctx, templateId);
  if (!loaded) {
    return {
      status: "TEMPLATE_NOT_FOUND",
      emailId: null,
      message: "This template no longer exists or has been removed.",
    };
  }
  await requireEventPermission(ctx, {
    workspaceId: loaded.template.workspaceId,
    eventId: loaded.template.eventId,
    requiredKey: "event.templates.manage",
  });

  if (loaded.template.type !== "attendee_email") {
    return {
      status: "UNSUPPORTED_TYPE",
      emailId: null,
      message: "Only attendee email templates can be sent.",
    };
  }
  if (loaded.template.status === "archived") {
    return {
      status: "UNAVAILABLE",
      emailId: null,
      message: "This template is archived and can't be sent.",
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
      emailId: null,
      message: "We couldn't find that attendee for this event.",
    };
  }

  const result = await renderAndEnqueueAttendeeEmail(
    {
      repos: ctx.repos,
      storage: ctx.storage,
      emailConfig: env.email,
      externalOrigin: env.externalOrigins[0] ?? "",
    },
    { template: loaded.template, attendee },
  );

  switch (result.status) {
    case "queued":
      return { status: "QUEUED", emailId: result.emailId, message: null };
    case "missing_recipient":
      return {
        status: "MISSING_RECIPIENT",
        emailId: null,
        message: "This attendee has no email address.",
      };
    case "missing_required_block":
      return {
        status: "MISSING_REQUIRED_BLOCK",
        emailId: null,
        message:
          "This email can't be sent yet — a required section is missing.",
      };
    case "invalid_content":
      return {
        status: "INVALID_CONTENT",
        emailId: null,
        message:
          "This email can't be sent because some of its content isn't allowed.",
      };
    case "missing_subject":
      return {
        status: "MISSING_SUBJECT",
        emailId: null,
        message: "This email needs a subject before it can be sent.",
      };
    case "missing_action_url":
      return {
        status: "MISSING_ACTION_URL",
        emailId: null,
        message: "The attendee's personal link couldn't be created.",
      };
    default:
      return {
        status: "UNAVAILABLE",
        emailId: null,
        message: "This email can't be sent right now. Please try again.",
      };
  }
};
