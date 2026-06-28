import type { Attendee, Repositories, Template } from "@runsheet/database";
import { logger } from "@runsheet/observability";
import type { StorageProvider } from "@/core/storage/storage.types";
import { loadBriefingData } from "./briefing-data";
import {
  type HybridActionUrls,
  type RenderTemplateResult,
  renderTemplate,
} from "./render-template";
import { resolveTemplateRenderStyle } from "./resolve-style";

type AttendeePreviewRepos = Pick<
  Repositories,
  | "guestlists"
  | "events"
  | "files"
  | "attendeeCustomFieldValues"
  | "customFields"
  | "assignedItems"
  | "items"
  | "eventDates"
>;

export type RenderAttendeePreviewDeps = {
  repos: AttendeePreviewRepos;
  storage: StorageProvider;
};

export type AttendeePreviewResult =
  | RenderTemplateResult
  | { status: "unavailable" };

/**
 * Internal render of a *specific* attendee-context template (`briefing_page` or
 * `attendee_email`) for a *specific* attendee, through the shared `renderTemplate`
 * foundation (definition-validated). Email templates also resolve their subject
 * and apply the action button target (see `renderTemplate`): preview passes no
 * `actionUrls` (button neutralized); the email-output path passes the server URL.
 *
 * Unlike the public route (`renderResolvedBriefing`) it does NOT bump access
 * counters and does NOT resolve the template via assignment precedence — the
 * member explicitly chose the template and attendee. Fails closed to
 * `unavailable`; never throws to the caller.
 */
export const renderAttendeeTemplate = async (
  deps: RenderAttendeePreviewDeps,
  args: {
    template: Pick<
      Template,
      "type" | "content" | "subject" | "styleConfiguration"
    >;
    attendee: Attendee;
    actionUrls?: HybridActionUrls | undefined;
  },
): Promise<AttendeePreviewResult> => {
  const { repos, storage } = deps;
  try {
    const guestlist = await repos.guestlists.findById(
      args.attendee.guestlistId,
    );
    if (!guestlist) return { status: "unavailable" };
    const event = await repos.events.findById(args.attendee.eventId);
    if (!event) return { status: "unavailable" };

    const data = await loadBriefingData(repos, {
      attendee: args.attendee,
      guestlist,
      event,
    });
    return await renderTemplate({
      document: args.template.content,
      type: args.template.type,
      subject: args.template.subject ?? undefined,
      actionUrls: args.actionUrls,
      context: {
        kind: "attendee",
        deps: {
          repos,
          storage,
          data,
          eventId: args.attendee.eventId,
          style: resolveTemplateRenderStyle(args.template.styleConfiguration),
        },
      },
    });
  } catch (err) {
    logger.error({ msg: "template.preview_failed", err });
    return { status: "unavailable" };
  }
};
