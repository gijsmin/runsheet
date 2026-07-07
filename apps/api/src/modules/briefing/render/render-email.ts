import type { Attendee, Template } from "@runsheet/database";
import {
  renderAttendeeEmailHtml,
  renderAttendeeEmailText,
} from "@runsheet/email/attendee-renderer";
import type { ResolvedBlockNode, TemplateRenderModel } from "./model";
import {
  type RenderAttendeePreviewDeps,
  renderAttendeeTemplate,
} from "./preview";
import type { HybridActionUrls } from "./render-template";

export type RenderAttendeeEmailResult =
  | {
      status: "ok";
      subject: string;
      html: string;
      text: string;
      model: TemplateRenderModel;
    }
  | { status: "missing_required_block"; message: string }
  | { status: "invalid_content"; message: string }
  | { status: "missing_subject"; message: string }
  | { status: "missing_action_url"; message: string }
  | { status: "unavailable" };

/**
 * True when a hybrid `email_button` lacks a resolved (server-injected) target —
 * the email cannot be rendered without the attendee's action link. Recurses into
 * container blocks.
 */
const hasUnresolvedEmailAction = (blocks: ResolvedBlockNode[]): boolean =>
  blocks.some((block) => {
    switch (block.type) {
      case "email_button":
        return block.href === null;
      case "callout":
      case "listItem":
        return hasUnresolvedEmailAction(block.content);
      case "bulletList":
      case "orderedList":
        return block.content.some((item) =>
          hasUnresolvedEmailAction(item.content),
        );
      default:
        return false;
    }
  });

/**
 * Renders a saved `attendee_email` template into email-ready output (subject +
 * HTML + plain text) for a specific attendee, injecting the server-managed action
 * URL into the required action button. **Prepares** sending — it does not send,
 * enqueue, or touch the worker.
 *
 * The action URL is server-owned (never the author's href). If the required action
 * button has no resolved target, the render fails with `missing_action_url`.
 */
export const renderAttendeeEmailTemplate = async (
  deps: RenderAttendeePreviewDeps,
  args: {
    template: Pick<
      Template,
      "type" | "content" | "subject" | "styleConfiguration"
    >;
    attendee: Attendee;
    actionUrls: HybridActionUrls;
  },
): Promise<RenderAttendeeEmailResult> => {
  const result = await renderAttendeeTemplate(deps, {
    template: args.template,
    attendee: args.attendee,
    actionUrls: args.actionUrls,
  });

  if (result.status !== "ok") {
    return result.status === "unavailable"
      ? { status: "unavailable" }
      : { status: result.status, message: result.message };
  }

  if (hasUnresolvedEmailAction(result.model.content)) {
    return {
      status: "missing_action_url",
      message:
        "The attendee's action link is missing, so this email can't be rendered.",
    };
  }

  return {
    status: "ok",
    subject: result.subject ?? "",
    html: await renderAttendeeEmailHtml(result.model),
    text: renderAttendeeEmailText(result.model),
    model: result.model,
  };
};
