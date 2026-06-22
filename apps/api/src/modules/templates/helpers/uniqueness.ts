import type { Repositories, TemplateType } from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";

/** Rejects a duplicate template name within the same event + type. */
export const assertTemplateNameAvailable = async (
  repos: Repositories,
  args: {
    eventId: string;
    type: TemplateType;
    name: string;
    excludeTemplateId?: string;
  },
): Promise<void> => {
  const existing = await repos.templates.findByEventTypeAndName({
    eventId: args.eventId,
    type: args.type,
    name: args.name,
    ...(args.excludeTemplateId
      ? { excludeTemplateId: args.excludeTemplateId }
      : {}),
  });
  if (existing) {
    throw new ApiError(
      "CONFLICT",
      "A template with this name already exists for this type",
      { path: ["name"] },
    );
  }
};
