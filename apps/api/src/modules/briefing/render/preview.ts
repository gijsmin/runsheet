import type { Attendee, Repositories, Template } from "@runsheet/database";
import { logger } from "@runsheet/observability";
import type { StorageProvider } from "@/core/storage/storage.types";
import { loadBriefingData } from "./briefing-data";
import { type RenderTemplateResult, renderTemplate } from "./render-template";
import { resolveTemplateRenderStyle } from "./resolve-style";

type BriefingPreviewRepos = Pick<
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

export type RenderBriefingPreviewDeps = {
  repos: BriefingPreviewRepos;
  storage: StorageProvider;
};

export type BriefingPreviewResult =
  | RenderTemplateResult
  | { status: "unavailable" };

/**
 * Internal preview render of a *specific* briefing template for a *specific*
 * attendee, through the shared `renderTemplate` foundation (definition-validated).
 *
 * Unlike the public route (`renderResolvedBriefing`) it does NOT bump access
 * counters and does NOT resolve the template via assignment precedence — the
 * member explicitly chose the template and attendee. Fails closed to
 * `unavailable`; never throws to the resolver.
 */
export const renderBriefingPreview = async (
  deps: RenderBriefingPreviewDeps,
  args: {
    template: Pick<Template, "content" | "styleConfiguration">;
    attendee: Attendee;
  },
): Promise<BriefingPreviewResult> => {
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
      type: "briefing_page",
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
    logger.error({ msg: "briefing.preview_failed", err });
    return { status: "unavailable" };
  }
};
