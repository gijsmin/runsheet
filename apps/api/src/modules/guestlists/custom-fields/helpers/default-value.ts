import type {
  CustomFieldDefaultValue,
  CustomFieldOption,
} from "@runsheet/database";
import {
  type CustomFieldType,
  normalizeCustomFieldDefaultValue,
  validateCustomFieldDefinition,
} from "@runsheet/validation";
import { ApiError } from "@/core/errors/api-error";

export const assertValidCustomFieldDefinition = (args: {
  type: CustomFieldType;
  options: readonly CustomFieldOption[] | null;
  defaultValue: unknown;
}): CustomFieldDefaultValue | null => {
  const validation = validateCustomFieldDefinition(args);
  if (!validation.ok) {
    const path = validation.issues[0]?.path.map(String);
    throw new ApiError("INVALID_INPUT", "Invalid custom field definition", {
      details: { issues: validation.issues },
      ...(path ? { path } : {}),
    });
  }

  const normalized = normalizeCustomFieldDefaultValue({
    type: args.type,
    options: args.options ?? [],
    defaultValue: args.defaultValue,
  });
  if (!normalized.ok) {
    throw new ApiError("INVALID_INPUT", normalized.message, {
      path: ["defaultValue"],
    });
  }
  return normalized.value;
};
