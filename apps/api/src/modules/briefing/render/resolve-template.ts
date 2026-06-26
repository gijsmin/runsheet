import type { Guestlist, Repositories, Template } from "@runsheet/database";

/**
 * Outcome of briefing-template selection. `no_template` drives "not published
 * yet"; `unavailable_logged` drives a generic unavailable **plus** a task-09
 * admin-alert carrying only non-secret ids.
 */
export type ResolveTemplateResult =
  | { kind: "ok"; template: Template }
  | { kind: "no_template" }
  | { kind: "unavailable_logged"; reason: string; templateId: string | null };

type TemplateRepos = Pick<Repositories, "templates">;

/**
 * SINGLE SEAM for briefing template selection (spec 0037 §Template Resolution).
 * The ONLY place `guestlist.briefingTemplateId` is interpreted for selection;
 * 0038 later replaces only this body with `resolveTemplate(attendee,
 * "briefing_page")`. Backend statuses are `active|archived` only (no `draft`).
 */
export const resolveBriefingTemplateForAttendee = async (
  repos: TemplateRepos,
  args: { guestlist: Guestlist; eventId: string },
): Promise<ResolveTemplateResult> => {
  const templateId = args.guestlist.briefingTemplateId;
  if (!templateId) return { kind: "no_template" };

  const template = await repos.templates.findById(templateId);
  if (
    !template ||
    template.deletedAt !== null ||
    template.status === "archived" ||
    template.eventId !== args.eventId ||
    template.type !== "briefing_page"
  ) {
    return {
      kind: "unavailable_logged",
      reason: !template ? "missing" : "invalid",
      templateId,
    };
  }

  return { kind: "ok", template };
};
