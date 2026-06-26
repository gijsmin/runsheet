import type { Guestlist, Repositories, Template } from "@runsheet/database";
import { logger } from "@runsheet/observability";
import { resolveTemplate } from "@/modules/templates/resolve/resolve-template";

/**
 * Outcome of briefing-template selection. `no_template` drives "not published
 * yet"; `unavailable_logged` drives a generic unavailable **plus** a task-09
 * admin-alert carrying only non-secret ids.
 */
export type ResolveTemplateResult =
  | { kind: "ok"; template: Template }
  | { kind: "no_template" }
  | { kind: "unavailable_logged"; reason: string; templateId: string | null };

type TemplateRepos = Pick<Repositories, "templates" | "templateAssignments">;

/**
 * SINGLE SEAM for briefing template selection (spec 0037 §Template Resolution,
 * upgraded by 0038A). Delegates to the generic `resolveTemplate` over
 * `template_assignments` — the guestlist slot only; event-default is excluded
 * for briefing (`includeEventDefault: false`). The public signature +
 * `ResolveTemplateResult` shape are unchanged. `template_assignments` is the
 * only source; there is no legacy fallback and the removed guestlist briefing
 * column is never read. Backend statuses are `active|archived` only (no `draft`).
 */
export const resolveBriefingTemplateForAttendee = async (
  repos: TemplateRepos,
  args: { guestlist: Guestlist; eventId: string },
): Promise<ResolveTemplateResult> => {
  const outcome = await resolveTemplate(repos, {
    workspaceId: args.guestlist.workspaceId,
    eventId: args.eventId,
    templateType: "briefing_page",
    guestlistId: args.guestlist.id,
    includeEventDefault: false,
  });

  // Resolution-source observability (no secrets, no access_key, no legacy fallback).
  logger.debug({
    msg: "briefing.template_resolved",
    source: outcome.source,
    guestlist_id: args.guestlist.id,
    event_id: args.eventId,
  });

  if (outcome.template) return { kind: "ok", template: outcome.template };
  if (outcome.source === "unusable_assignment_fallthrough") {
    return {
      kind: "unavailable_logged",
      reason: outcome.unusableReason ?? "invalid",
      templateId: outcome.unusableTemplateId ?? null,
    };
  }
  // none | disabled → not published yet.
  return { kind: "no_template" };
};
