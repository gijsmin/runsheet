import type { TranslationKey } from "@runsheet/i18n";
import type { workspaceLocaleValues } from "@runsheet/validation";
import type { AppErrorCode } from "@/lib/app-error";

export type WorkspaceLocaleValue = (typeof workspaceLocaleValues)[number];
export type WorkspaceStartOfWeekInput = "SUNDAY" | "MONDAY";

export type TimeRegionField =
  | "defaultTimezone"
  | "defaultLocale"
  | "startOfWeek";

export type TimeRegionFormValues = {
  defaultTimezone: string | null;
  defaultLocale: WorkspaceLocaleValue | null;
  startOfWeek: WorkspaceStartOfWeekInput | null;
};

export type TimeRegionPreferenceValue =
  TimeRegionFormValues[keyof TimeRegionFormValues];

export type TimeRegionUpdateInput = Partial<TimeRegionFormValues>;

export type TimeRegionAutosaveDecision =
  | {
      field: TimeRegionField;
      kind: "noop";
      value: TimeRegionPreferenceValue;
    }
  | {
      field: TimeRegionField;
      input: TimeRegionUpdateInput;
      kind: "save";
      value: TimeRegionPreferenceValue;
    };

type TimeRegionAutosaveInput = {
  draftValue: TimeRegionPreferenceValue;
  field: TimeRegionField;
  savedValue: TimeRegionPreferenceValue;
};

export type TimeRegionErrorMapping =
  | {
      field: TimeRegionField;
      messageKey: TranslationKey;
      target: "field";
    }
  | {
      messageKey: TranslationKey;
      target: "root";
    };

type TimeRegionErrorInput =
  | {
      code: AppErrorCode;
      path?: readonly string[] | undefined;
    }
  | null
  | undefined;

const WORKSPACE_LOCALE_OPTIONS = [
  {
    labelKey: "workspaceSettings.timeRegion.defaultLocale.options.enUS",
    value: "en-US",
  },
  {
    labelKey: "workspaceSettings.timeRegion.defaultLocale.options.enGB",
    value: "en-GB",
  },
  {
    labelKey: "workspaceSettings.timeRegion.defaultLocale.options.nlNL",
    value: "nl-NL",
  },
] as const satisfies ReadonlyArray<{
  labelKey: TranslationKey;
  value: WorkspaceLocaleValue;
}>;

type TimezonePreviewInput = {
  browserTimezone?: string | null | undefined;
  locale?: string | undefined;
  now?: Date | undefined;
  timezone: string | null;
};

/** Returns the curated locale choices for workspace defaults. */
export const getWorkspaceLocaleOptions = () => [...WORKSPACE_LOCALE_OPTIONS];

const START_OF_WEEK_OPTIONS = [
  {
    labelKey: "workspaceSettings.timeRegion.startOfWeek.options.sunday",
    value: "SUNDAY",
  },
  {
    labelKey: "workspaceSettings.timeRegion.startOfWeek.options.monday",
    value: "MONDAY",
  },
] as const satisfies ReadonlyArray<{
  labelKey: TranslationKey;
  value: WorkspaceStartOfWeekInput;
}>;

/** Returns the supported start-of-week choices for workspace defaults. */
export const getWorkspaceStartOfWeekOptions = () => [...START_OF_WEEK_OPTIONS];

/** Resolves the display copy key for the selected start-of-week value. */
export const getStartOfWeekLabelKey = (
  value: WorkspaceStartOfWeekInput | string | null,
): TranslationKey => {
  if (!value) return "workspaceSettings.timeRegion.startOfWeek.fallback";
  return (
    START_OF_WEEK_OPTIONS.find((option) => option.value === value)?.labelKey ??
    "workspaceSettings.timeRegion.startOfWeek.label"
  );
};

/** Builds a single-field workspace preference update payload. */
export const buildTimeRegionUpdatePayload = ({
  field,
  value,
}: {
  field: TimeRegionField;
  value: TimeRegionPreferenceValue;
}): TimeRegionUpdateInput => {
  switch (field) {
    case "defaultTimezone":
      return { defaultTimezone: value as string | null };
    case "defaultLocale":
      return { defaultLocale: value as WorkspaceLocaleValue | null };
    case "startOfWeek":
      return { startOfWeek: value as WorkspaceStartOfWeekInput | null };
  }
};

/** Decides whether a preference draft should autosave or no-op. */
export const getTimeRegionAutosaveDecision = ({
  draftValue,
  field,
  savedValue,
}: TimeRegionAutosaveInput): TimeRegionAutosaveDecision => {
  const value = normalizeTimeRegionValue(draftValue);

  if (value === savedValue) {
    return { field, kind: "noop", value };
  }

  return {
    field,
    input: buildTimeRegionUpdatePayload({ field, value }),
    kind: "save",
    value,
  };
};

const FALLBACK_KEYS = {
  defaultTimezone: "workspaceSettings.timeRegion.defaultTimezone.fallback",
  defaultLocale: "workspaceSettings.timeRegion.defaultLocale.fallback",
  startOfWeek: "workspaceSettings.timeRegion.startOfWeek.fallback",
} as const satisfies Record<TimeRegionField, TranslationKey>;

/** Resolves null workspace preferences to their fallback copy keys. */
export const resolveTimeRegionFallback = (
  field: TimeRegionField,
  value: TimeRegionPreferenceValue,
): { messageKey: TranslationKey } | null =>
  value === null ? { messageKey: FALLBACK_KEYS[field] } : null;

/** Maps preference update failures to field or root copy. */
export const mapTimeRegionError = (
  error: TimeRegionErrorInput,
): TimeRegionErrorMapping => {
  if (
    error?.code === "INVALID_TIMEZONE" ||
    isFieldError(error, "defaultTimezone")
  ) {
    return {
      field: "defaultTimezone",
      messageKey: "workspaceSettings.timeRegion.errors.invalidTimezone",
      target: "field",
    };
  }

  if (isFieldError(error, "defaultLocale")) {
    return {
      field: "defaultLocale",
      messageKey: "workspaceSettings.timeRegion.errors.invalidLocale",
      target: "field",
    };
  }

  if (isFieldError(error, "startOfWeek")) {
    return {
      field: "startOfWeek",
      messageKey: "workspaceSettings.timeRegion.errors.invalidStartOfWeek",
      target: "field",
    };
  }

  return {
    messageKey: "workspaceSettings.errors.unknown",
    target: "root",
  };
};

/** Formats a timezone preview for the effective workspace/browser value. */
export const resolveTimezonePreview = ({
  browserTimezone = getBrowserTimezone(),
  locale = "en-US",
  now = new Date(),
  timezone,
}: TimezonePreviewInput): {
  source: "browser" | "workspace";
  text: string;
  timezone: string;
} | null => {
  const resolvedTimezone = timezone ?? browserTimezone;
  if (!resolvedTimezone) return null;

  try {
    const text = new Intl.DateTimeFormat(locale, {
      hour: "numeric",
      minute: "2-digit",
      timeZone: resolvedTimezone,
      timeZoneName: "short",
    }).format(now);

    return {
      source: timezone ? "workspace" : "browser",
      text,
      timezone: resolvedTimezone,
    };
  } catch {
    return null;
  }
};

const normalizeTimeRegionValue = (
  value: TimeRegionPreferenceValue,
): TimeRegionPreferenceValue => {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};

const isFieldError = (
  error: TimeRegionErrorInput,
  field: TimeRegionField,
): boolean =>
  error?.code === "INVALID_INPUT" && (error.path?.includes(field) ?? false);

const getBrowserTimezone = (): string | null => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone ?? null;
  } catch {
    return null;
  }
};
