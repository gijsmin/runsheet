import type { useTranslation } from "@runsheet/i18n";
import {
  eventDescriptionSchema,
  eventLocationSchema,
  eventNameSchema,
  eventSlugSchema,
  eventTimezoneSchema,
  z,
} from "@runsheet/validation";

export const createEventSettingsFormSchema = (
  t: ReturnType<typeof useTranslation>,
) =>
  z.object({
    name: z.string().superRefine((value, context) => {
      if (eventNameSchema.safeParse(value).success) return;
      context.addIssue({
        code: "custom",
        message: t("events.settings.general.errors.nameInvalid"),
      });
    }),
    slug: z.string().superRefine((value, context) => {
      if (eventSlugSchema.safeParse(value.trim()).success) return;
      context.addIssue({
        code: "custom",
        message: t("events.settings.general.errors.slugInvalid"),
      });
    }),
    timezone: z.string().superRefine((value, context) => {
      if (eventTimezoneSchema.safeParse(value.trim()).success) return;
      context.addIssue({
        code: "custom",
        message: t("events.settings.general.errors.timezoneInvalid"),
      });
    }),
    description: z.string().superRefine((value, context) => {
      const trimmed = value.trim();
      const candidate = trimmed.length === 0 ? null : trimmed;
      if (eventDescriptionSchema.safeParse(candidate).success) return;
      context.addIssue({
        code: "custom",
        message: t("events.settings.general.errors.descriptionInvalid"),
      });
    }),
    location: z.string().superRefine((value, context) => {
      const trimmed = value.trim();
      const candidate = trimmed.length === 0 ? null : trimmed;
      if (eventLocationSchema.safeParse(candidate).success) return;
      context.addIssue({
        code: "custom",
        message: t("events.settings.general.errors.locationInvalid"),
      });
    }),
  });
