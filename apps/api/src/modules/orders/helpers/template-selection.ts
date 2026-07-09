import type { Repositories, Template } from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";

/**
 * Order template selection gate (spec 0032 D3): the selected template must be
 * same-event, type `order_page`, and active. Applied at selection
 * (update-order) and re-validated at send. Required-block validation is wired
 * in by task 07 (`assertOrderTemplateContentValid`); until then this covers
 * the structural gates.
 */
export const assertSelectableOrderTemplate = async (
  repos: Repositories,
  args: { templateId: string; eventId: string },
): Promise<Template> => {
  const template = await repos.templates.findById(args.templateId);
  if (!template || template.deletedAt !== null) {
    throw new ApiError("NOT_FOUND", "Template not found");
  }
  if (template.eventId !== args.eventId) {
    throw new ApiError("NOT_FOUND", "Template not found");
  }
  if (template.type !== "order_page") {
    throw new ApiError(
      "INVALID_INPUT",
      "Order portal templates must be of type order page",
    );
  }
  if (template.status !== "active") {
    throw new ApiError(
      "INVALID_INPUT",
      "Order portal templates must be active",
    );
  }
  return template;
};
