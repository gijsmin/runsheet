import type { TemplateType } from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";

/**
 * Template type is chosen at creation and is immutable thereafter. An update
 * that supplies a *different* `type` is rejected; supplying the unchanged type
 * (as the dashboard does on every save) is a no-op. The input still carries
 * `type` for backward compatibility, but it can never change the stored value.
 */
export const assertTemplateTypeUnchanged = (args: {
  currentType: TemplateType;
  nextType: TemplateType | undefined;
}): void => {
  if (args.nextType !== undefined && args.nextType !== args.currentType) {
    throw new ApiError(
      "INVALID_INPUT",
      "Template type cannot be changed after creation",
      { path: ["type"] },
    );
  }
};
