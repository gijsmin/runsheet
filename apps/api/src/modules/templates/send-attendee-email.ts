import type { Attendee, Repositories, Template } from "@runsheet/database";
import type { StorageProvider } from "@/core/storage/storage.types";
import { buildAttendeeActionUrl } from "@/modules/briefing/attendee-action-url";
import { renderAttendeeEmailTemplate } from "@/modules/briefing/render/render-email";
import type { EmailConfig } from "@/modules/email/config";
import { enqueuePrerenderedEmail } from "@/modules/email/outbox/enqueue-prerendered";

/** Audit/lookup key stamped on the outbox row for attendee template emails. */
export const ATTENDEE_EMAIL_TEMPLATE_KEY = "attendee_email.v1";

export type SendAttendeeEmailResult =
  | { status: "queued"; emailId: string; deduped: boolean }
  | { status: "missing_recipient" }
  | { status: "missing_required_block" }
  | { status: "invalid_content" }
  | { status: "missing_subject" }
  | { status: "missing_action_url" }
  | { status: "unavailable" };

type SendAttendeeEmailDeps = {
  repos: Repositories;
  storage: StorageProvider;
  emailConfig: EmailConfig;
  externalOrigin: string;
};

/**
 * Renders a saved `attendee_email` template for one attendee and enqueues it
 * through the existing email outbox (same table/worker/provider as system mail).
 * The action button target is the attendee's server-managed personal link (never
 * an author href). Returns a typed result and NEVER enqueues on a render failure.
 *
 * The caller (resolver) owns auth, the `attendee_email` type guard, and
 * event/workspace alignment; this function owns recipient/URL/render/enqueue.
 */
export const renderAndEnqueueAttendeeEmail = async (
  deps: SendAttendeeEmailDeps,
  args: {
    template: Pick<
      Template,
      | "id"
      | "workspaceId"
      | "type"
      | "content"
      | "subject"
      | "styleConfiguration"
    >;
    attendee: Attendee;
  },
): Promise<SendAttendeeEmailResult> => {
  const to = args.attendee.email?.trim();
  if (!to) return { status: "missing_recipient" };

  let actionUrl: string;
  try {
    actionUrl = buildAttendeeActionUrl(
      deps.externalOrigin,
      args.attendee.accessKey,
    );
  } catch {
    return { status: "unavailable" };
  }

  const rendered = await renderAttendeeEmailTemplate(
    { repos: deps.repos, storage: deps.storage },
    {
      template: args.template,
      attendee: args.attendee,
      actionUrls: { email_button: actionUrl },
    },
  );
  if (rendered.status !== "ok") {
    return rendered.status === "unavailable"
      ? { status: "unavailable" }
      : { status: rendered.status };
  }

  const enqueued = await enqueuePrerenderedEmail(deps.repos, deps.emailConfig, {
    templateKey: ATTENDEE_EMAIL_TEMPLATE_KEY,
    to,
    subject: rendered.subject,
    html: rendered.html,
    text: rendered.text,
    encryptBody: true,
    metadata: {
      workspaceId: args.template.workspaceId,
      resourceId: args.template.id,
      source: "event",
      criticality: "best_effort",
    },
  });
  return enqueued.status === "queued"
    ? { status: "queued", emailId: enqueued.id, deduped: enqueued.deduped }
    : { status: "unavailable" };
};
