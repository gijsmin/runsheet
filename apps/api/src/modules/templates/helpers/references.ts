import type { Repositories, TemplateType } from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";

/**
 * Blocks a `type` change while the template is referenced by any non-deleted
 * guestlist (briefing slot). Archive/delete-while-referenced are handled
 * separately (archive allowed; delete blocked by the FK `restrict`).
 */
export const assertTemplateTypeChangeAllowed = async (
  repos: Repositories,
  args: {
    templateId: string;
    currentType: TemplateType;
    nextType: TemplateType;
  },
): Promise<void> => {
  if (args.nextType === args.currentType) return;
  const referencing = await repos.templates.findReferencingGuestlists(
    args.templateId,
  );
  if (referencing.length > 0) {
    throw new ApiError(
      "INVALID_INPUT",
      "Template type cannot be changed while it is referenced by a guestlist",
      { path: ["type"] },
    );
  }
};
