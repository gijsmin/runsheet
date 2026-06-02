import type { FormErrorMessages } from "@/lib/form-errors";
import type { ActiveEvent } from "@/modules/events/context/event-context";
import type { EventSettingsField } from "@/modules/events/lib/event-settings-autosave";

export type EventSettingsFormValues = {
  name: string;
  slug: string;
  timezone: string;
  description: string;
  location: string;
};

export const SLUG_DIALOG_OPEN_DELAY_MS = 150;

export const EVENT_SETTINGS_FORM_ERROR_MESSAGES: FormErrorMessages<EventSettingsFormValues> =
  {
    fallback: "events.settings.general.errors.unknown",
    fields: {
      name: { INVALID_INPUT: "events.settings.general.errors.nameInvalid" },
      slug: {
        INVALID_INPUT: "events.settings.general.errors.slugInvalid",
        SLUG_RESERVED: "events.settings.general.errors.slugReserved",
        SLUG_TAKEN: "events.settings.general.errors.slugTaken",
      },
      timezone: {
        INVALID_INPUT: "events.settings.general.errors.timezoneInvalid",
      },
      description: {
        INVALID_INPUT: "events.settings.general.errors.descriptionInvalid",
      },
      location: {
        INVALID_INPUT: "events.settings.general.errors.locationInvalid",
      },
    },
  };

export const getEventSettingsFormDefaults = (
  event: ActiveEvent,
): EventSettingsFormValues => ({
  name: event.name,
  slug: event.slug,
  timezone: event.timezone,
  description: event.description ?? "",
  location: event.location ?? "",
});

export const getSavedValueForField = (
  event: ActiveEvent,
  field: EventSettingsField,
): string => {
  if (field === "description") return event.description ?? "";
  if (field === "location") return event.location ?? "";
  return event[field];
};
