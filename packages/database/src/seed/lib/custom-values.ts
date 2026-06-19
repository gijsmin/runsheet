import type { Faker } from "@faker-js/faker";
import type { CustomFieldBlueprint, CustomFieldValue } from "./blueprint";

const DEFAULT_FILL_RATE = 0.8;

/**
 * Generates a custom-field value for one attendee, or `undefined` to leave the
 * field empty. Required fields always fill; optional fields fill with
 * `fillRate` probability (default 0.8) so empty "Add" states still appear.
 */
export const generateCustomFieldValue = (
  faker: Faker,
  field: CustomFieldBlueprint,
): CustomFieldValue | undefined => {
  if (!field.fill) return undefined;
  if (!field.required) {
    const rate = field.fillRate ?? DEFAULT_FILL_RATE;
    if (!faker.datatype.boolean({ probability: rate })) return undefined;
  }
  return field.fill(faker);
};
