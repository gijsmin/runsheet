import {
  eventDescriptionSchema,
  eventLocationSchema,
  eventNameSchema,
  eventSlugSchema,
  eventTimezoneSchema,
  isReservedEventSlug,
} from "@runsheet/validation";

export type EventSettingsField =
  | "name"
  | "slug"
  | "timezone"
  | "description"
  | "location";

export type EventSettingsUpdateInput = {
  name?: string | null;
  slug?: string | null;
  timezone?: string | null;
  description?: string | null;
  location?: string | null;
};

type EventSettingsAutosaveMessageKey =
  | "events.settings.general.errors.nameInvalid"
  | "events.settings.general.errors.slugInvalid"
  | "events.settings.general.errors.slugReserved"
  | "events.settings.general.errors.timezoneInvalid"
  | "events.settings.general.errors.descriptionInvalid"
  | "events.settings.general.errors.locationInvalid";

export type EventSettingsAutosaveDecision =
  | { field: EventSettingsField; kind: "noop"; value: string }
  | {
      field: EventSettingsField;
      kind: "invalid";
      messageKey: EventSettingsAutosaveMessageKey;
      value: string;
    }
  | {
      field: EventSettingsField;
      input: EventSettingsUpdateInput;
      kind: "save";
      value: string;
    };

export type EventSettingsPostSaveAction =
  | { kind: "none" }
  | { kind: "refresh-shell" }
  | { kind: "navigate-to-slug"; slug: string };

export type EventSettingsSaveStatus = "saving" | "saved" | null;

type EventSettingsAutosaveInput = {
  draftValue: string;
  field: EventSettingsField;
  savedValue: string;
};

export const getEventSettingsSaveStatus = ({
  field,
  savedField,
  savingField,
}: {
  field: EventSettingsField;
  savedField: EventSettingsField | null;
  savingField: EventSettingsField | null;
}): EventSettingsSaveStatus =>
  savingField === field ? "saving" : savedField === field ? "saved" : null;

/** Computes whether an event settings field should autosave and with which payload. */
export const getEventSettingsAutosaveDecision = ({
  draftValue,
  field,
  savedValue,
}: EventSettingsAutosaveInput): EventSettingsAutosaveDecision => {
  const value = draftValue.trim();
  if (value === savedValue.trim()) {
    return { field, kind: "noop", value };
  }

  if (field === "name") {
    const parsed = eventNameSchema.safeParse(value);
    if (!parsed.success) {
      return {
        field,
        kind: "invalid",
        messageKey: "events.settings.general.errors.nameInvalid",
        value,
      };
    }
    return { field, input: { name: parsed.data }, kind: "save", value };
  }

  if (field === "timezone") {
    const parsed = eventTimezoneSchema.safeParse(value);
    if (!parsed.success) {
      return {
        field,
        kind: "invalid",
        messageKey: "events.settings.general.errors.timezoneInvalid",
        value,
      };
    }
    return { field, input: { timezone: parsed.data }, kind: "save", value };
  }

  if (field === "description") {
    const normalized = value.length === 0 ? null : value;
    const parsed = eventDescriptionSchema.safeParse(normalized);
    if (!parsed.success) {
      return {
        field,
        kind: "invalid",
        messageKey: "events.settings.general.errors.descriptionInvalid",
        value,
      };
    }
    return { field, input: { description: parsed.data }, kind: "save", value };
  }

  if (field === "location") {
    const normalized = value.length === 0 ? null : value;
    const parsed = eventLocationSchema.safeParse(normalized);
    if (!parsed.success) {
      return {
        field,
        kind: "invalid",
        messageKey: "events.settings.general.errors.locationInvalid",
        value,
      };
    }
    return { field, input: { location: parsed.data }, kind: "save", value };
  }

  const parsed = eventSlugSchema.safeParse(value);
  if (!parsed.success) {
    return {
      field,
      kind: "invalid",
      messageKey: "events.settings.general.errors.slugInvalid",
      value,
    };
  }
  if (isReservedEventSlug(parsed.data)) {
    return {
      field,
      kind: "invalid",
      messageKey: "events.settings.general.errors.slugReserved",
      value,
    };
  }
  return { field, input: { slug: parsed.data }, kind: "save", value };
};

/**
 * Returns the route-shell follow-up for a saved General settings field. The
 * sidebar and breadcrumbs read from TanStack loader data, so shell-visible
 * fields need the route loader refreshed after urql cache updates.
 * `description` and `location` are not shell-visible so they return `none`.
 */
export const getEventSettingsPostSaveAction = ({
  field,
  resultSlug,
  savedSlug,
}: {
  field: EventSettingsField;
  resultSlug: string;
  savedSlug: string;
}): EventSettingsPostSaveAction => {
  if (field === "slug" && resultSlug !== savedSlug) {
    return { kind: "navigate-to-slug", slug: resultSlug };
  }
  if (field === "name") {
    return { kind: "refresh-shell" };
  }
  return { kind: "none" };
};
