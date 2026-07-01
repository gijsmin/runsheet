import type { Attendee, Repositories } from "@runsheet/database";
import { logger } from "@runsheet/observability";
import { validateAgainstTemplateDefinition } from "@runsheet/validation";
import type { StorageProvider } from "@/core/storage/storage.types";
import { loadBriefingData } from "./briefing-data";
import { buildTemplateRenderModel } from "./build-model";
import type { TemplateRenderModel } from "./model";
import { resolveTemplateRenderStyle } from "./resolve-style";
import { resolveBriefingTemplateForAttendee } from "./resolve-template";

export type { TemplateRenderModel } from "./model";
export { resolveBriefingContext } from "./resolve-context";

export type RenderedBriefing =
  | { state: "ok"; model: TemplateRenderModel }
  | { state: "no_template" }
  | { state: "unavailable" };

type BriefingRenderRepos = Pick<
  Repositories,
  | "attendees"
  | "guestlists"
  | "events"
  | "templates"
  | "templateAssignments"
  | "files"
  | "attendeeCustomFieldValues"
  | "customFields"
  | "assignedItems"
  | "items"
  | "eventDates"
>;

export type RenderBriefingDeps = {
  repos: BriefingRenderRepos;
  storage: StorageProvider;
};

/**
 * Template + render stage for an already-resolved live attendee (spec 0037,
 * task 04). The caller (the route) has run the access gates + rate buckets.
 * Bumps `accessed_at`/`access_count` on the open, selects the template through
 * the single seam, re-validates content, loads the bounded bag, and builds the
 * typed model. Fails closed to `unavailable` — never throws to the transport.
 */
export const renderResolvedBriefing = async (
  deps: RenderBriefingDeps,
  attendee: Attendee,
): Promise<RenderedBriefing> => {
  const { repos, storage } = deps;
  try {
    // A real open: bump counters regardless of the template outcome (the
    // debounced activity event is task 09).
    await repos.attendees.touchExternalAccess(attendee.id);

    const guestlist = await repos.guestlists.findById(attendee.guestlistId);
    if (!guestlist) return { state: "unavailable" };
    const event = await repos.events.findById(attendee.eventId);
    if (!event) return { state: "unavailable" };

    const resolved = await resolveBriefingTemplateForAttendee(repos, {
      guestlist,
      eventId: attendee.eventId,
    });
    if (resolved.kind === "no_template") return { state: "no_template" };
    if (resolved.kind === "unavailable_logged") {
      // Misconfiguration → generic unavailable + admin-alert seam (task 09).
      logger.warn({
        msg: "briefing.template_unavailable",
        reason: resolved.reason,
        template_id: resolved.templateId,
        attendee_id: attendee.id,
        event_id: attendee.eventId,
      });
      return { state: "unavailable" };
    }

    // Re-validate stored content at render; invalid/misconfigured →
    // unavailable + admin-alert. This includes required system blocks.
    const validation = validateAgainstTemplateDefinition(
      resolved.template.content,
      "briefing_page",
    );
    if (!validation.success) {
      logger.error({
        msg: "briefing.template_invalid",
        template_id: resolved.template.id,
        attendee_id: attendee.id,
        event_id: attendee.eventId,
        error: validation.error.message,
      });
      return { state: "unavailable" };
    }

    const data = await loadBriefingData(repos, { attendee, guestlist, event });
    const model = await buildTemplateRenderModel(validation.document, {
      repos,
      storage,
      data,
      eventId: attendee.eventId,
      style: resolveTemplateRenderStyle(resolved.template.styleConfiguration),
    });
    return { state: "ok", model };
  } catch (err) {
    // Fail closed: never leak a 500/stack to the public surface.
    logger.error({ msg: "briefing.render_failed", err });
    return { state: "unavailable" };
  }
};
