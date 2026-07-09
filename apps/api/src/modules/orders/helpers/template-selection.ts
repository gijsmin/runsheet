import type { Repositories, Template } from "@runsheet/database";
import { validateAgainstTemplateDefinition } from "@runsheet/validation";
import { ApiError } from "@/core/errors/api-error";

/**
 * Order template selection gate (spec 0032 D3): the selected template must be
 * same-event, type `order_page`, active, and carry every required functional
 * block — a template can never remove the partner's ability to submit.
 * Applied at selection (update-order) and re-validated at send.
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
  const validation = validateAgainstTemplateDefinition(
    template.content,
    "order_page",
  );
  if (!validation.success) {
    throw new ApiError(
      "INVALID_INPUT",
      validation.error.code === "MISSING_REQUIRED_BLOCK"
        ? "This template is missing required order page blocks and cannot be used for the portal"
        : "This template's content is not valid for the order portal",
    );
  }
  return template;
};
