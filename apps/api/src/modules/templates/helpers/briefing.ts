import type { Repositories } from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";

/**
 * Validates a guestlist briefing-template selection: the template must be in the
 * same event, of type `briefing_page`, active, and non-deleted. The FK only
 * enforces existence — these product rules are resolver-validated.
 */
export const assertSelectableBriefingTemplate = async (
  repos: Repositories,
  args: { eventId: string; templateId: string },
): Promise<void> => {
  const template = await repos.templates.findById(args.templateId);
  if (
    !template ||
    template.deletedAt !== null ||
    template.eventId !== args.eventId ||
    template.type !== "briefing_page" ||
    template.status !== "active"
  ) {
    throw new ApiError(
      "INVALID_INPUT",
      "Briefing template must be an active briefing page in this event",
      { path: ["briefingTemplateId"] },
    );
  }
};
