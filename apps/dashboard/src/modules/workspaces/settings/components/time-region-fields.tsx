import { useTranslation } from "@runsheet/i18n";
import {
  SettingsInlineStatus,
  type SettingsInlineStatusValue,
  SettingsPanelRow,
  SettingsPanelRowContent,
  SettingsPanelRowControl,
  SettingsPanelRowDescription,
  SettingsPanelRowLabel,
} from "@runsheet/ui/components/layout/settings-panel";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@runsheet/ui/components/ui/combobox";
import { Field, FieldError } from "@runsheet/ui/components/ui/field";
import { InputGroupAddon } from "@runsheet/ui/components/ui/input-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import { CalendarDaysIcon, ClockIcon, LanguagesIcon } from "lucide-react";
import { type ReactNode, useMemo } from "react";
import { Controller, useWatch } from "react-hook-form";
import { composeDescribedBy } from "@/lib/aria";
import type { useTimeRegionForm } from "@/modules/workspaces/settings/hooks/use-time-region-form";
import {
  getWorkspaceLocaleOptions,
  getWorkspaceStartOfWeekOptions,
  resolveTimeRegionFallback,
  resolveTimezonePreview,
  type TimeRegionField,
  type WorkspaceLocaleValue,
  type WorkspaceStartOfWeekInput,
} from "@/modules/workspaces/settings/lib/time-region-preferences";

const DEFAULT_SELECT_VALUE = "__default";

type FormHandle = ReturnType<typeof useTimeRegionForm>;

type LocaleComboboxItem = {
  label: string;
  value: WorkspaceLocaleValue;
};

const getSaveStatus = (handle: FormHandle, field: TimeRegionField) =>
  handle.savingField === field
    ? ("saving" as const)
    : handle.savedField === field
      ? ("saved" as const)
      : null;

const renderSaveStatus = (
  status: SettingsInlineStatusValue,
  savedLabel: string,
) => {
  if (!status) return null;
  return (
    <SettingsInlineStatus status={status}>
      {status !== "saving" && savedLabel}
    </SettingsInlineStatus>
  );
};

/** Timezone Combobox controlled by react-hook-form. Shows a live preview using the selected locale. */
export const TimeRegionTimezoneField = ({
  handle,
  timezoneOptions,
}: {
  handle: FormHandle;
  timezoneOptions: readonly string[];
}) => {
  const t = useTranslation();
  const watchedDefaultLocale = useWatch({
    control: handle.form.control,
    name: "defaultLocale",
  });
  const disabled = !handle.canUpdate;
  const status = getSaveStatus(handle, "defaultTimezone");

  return (
    <TimeRegionPreferenceRow
      fieldId="workspace-default-timezone"
      labelId="workspace-default-timezone-label"
      helperId="workspace-default-timezone-helper"
      label={t("workspaceSettings.timeRegion.defaultTimezone.label")}
      helper={t("workspaceSettings.timeRegion.defaultTimezone.helper")}
      status={renderSaveStatus(status, t("workspaceSettings.timeRegion.saved"))}
    >
      <Controller
        control={handle.form.control}
        name="defaultTimezone"
        render={({ field, fieldState }) => {
          const fallback = resolveTimeRegionFallback(
            "defaultTimezone",
            field.value,
          );
          const preview = resolveTimezonePreview({
            locale: watchedDefaultLocale ?? undefined,
            timezone: field.value,
          });
          const previewId = "workspace-default-timezone-preference-status";
          const errorId = "workspace-default-timezone-error";
          const fieldDisabled =
            disabled || handle.savingField === "defaultTimezone";

          return (
            <Field data-invalid={fieldState.invalid}>
              <Combobox
                items={timezoneOptions}
                value={field.value || null}
                disabled={fieldDisabled}
                onValueChange={(next) => {
                  const value = typeof next === "string" ? next : null;
                  field.onChange(value);
                  handle.clearFieldFeedback("defaultTimezone");
                  void handle.commitField("defaultTimezone");
                }}
              >
                <ComboboxInput
                  id="workspace-default-timezone"
                  size="sm"
                  showClear
                  disabled={fieldDisabled}
                  placeholder={t(
                    "workspaceSettings.timeRegion.defaultTimezone.fallback",
                  )}
                  aria-invalid={fieldState.invalid}
                  aria-describedby={composeDescribedBy([
                    "workspace-default-timezone-helper",
                    previewId,
                    fieldState.invalid ? errorId : null,
                  ])}
                >
                  <InputGroupAddon align="inline-start">
                    <ClockIcon aria-hidden="true" className="text-text-3" />
                  </InputGroupAddon>
                </ComboboxInput>
                <ComboboxContent>
                  <ComboboxEmpty>
                    {t("workspaceSettings.timeRegion.defaultTimezone.empty")}
                  </ComboboxEmpty>
                  <ComboboxList>
                    {(option: string) => (
                      <ComboboxItem key={option} value={option}>
                        {option}
                      </ComboboxItem>
                    )}
                  </ComboboxList>
                </ComboboxContent>
              </Combobox>
              <PreferenceStatus
                id={previewId}
                field="defaultTimezone"
                fallbackValue={fallback ? t(fallback.messageKey) : null}
                preview={preview?.text ?? null}
                timezone={preview?.timezone ?? null}
              />
              {fieldState.invalid ? (
                <FieldError id={errorId} errors={[fieldState.error]} />
              ) : null}
            </Field>
          );
        }}
      />
    </TimeRegionPreferenceRow>
  );
};

/** Locale Combobox controlled by react-hook-form. */
export const TimeRegionLocaleField = ({ handle }: { handle: FormHandle }) => {
  const t = useTranslation();
  const localeOptions = useMemo(
    () =>
      getWorkspaceLocaleOptions().map(
        (option): LocaleComboboxItem => ({
          label: t(option.labelKey),
          value: option.value,
        }),
      ),
    [t],
  );
  const disabled = !handle.canUpdate;
  const status = getSaveStatus(handle, "defaultLocale");

  return (
    <TimeRegionPreferenceRow
      fieldId="workspace-default-locale"
      labelId="workspace-default-locale-label"
      helperId="workspace-default-locale-helper"
      label={t("workspaceSettings.timeRegion.defaultLocale.label")}
      helper={t("workspaceSettings.timeRegion.defaultLocale.helper")}
      status={renderSaveStatus(status, t("workspaceSettings.timeRegion.saved"))}
    >
      <Controller
        control={handle.form.control}
        name="defaultLocale"
        render={({ field, fieldState }) => {
          const fallback = resolveTimeRegionFallback(
            "defaultLocale",
            field.value,
          );
          const statusId = "workspace-default-locale-preference-status";
          const errorId = "workspace-default-locale-error";
          const fieldDisabled =
            disabled || handle.savingField === "defaultLocale";
          const selectedLocale =
            localeOptions.find((option) => option.value === field.value) ??
            null;

          return (
            <Field data-invalid={fieldState.invalid}>
              <Combobox
                items={localeOptions}
                value={selectedLocale}
                disabled={fieldDisabled}
                onValueChange={(next) => {
                  const value = next?.value ?? null;
                  field.onChange(value);
                  handle.clearFieldFeedback("defaultLocale");
                  void handle.commitField("defaultLocale");
                }}
              >
                <ComboboxInput
                  id="workspace-default-locale"
                  size="sm"
                  showClear
                  disabled={fieldDisabled}
                  placeholder={t(
                    "workspaceSettings.timeRegion.defaultLocale.fallback",
                  )}
                  aria-invalid={fieldState.invalid}
                  aria-describedby={composeDescribedBy([
                    "workspace-default-locale-helper",
                    fallback ? statusId : null,
                    fieldState.invalid ? errorId : null,
                  ])}
                >
                  <InputGroupAddon align="inline-start">
                    <LanguagesIcon aria-hidden="true" className="text-text-3" />
                  </InputGroupAddon>
                </ComboboxInput>
                <ComboboxContent>
                  <ComboboxEmpty>
                    {t("workspaceSettings.timeRegion.defaultLocale.empty")}
                  </ComboboxEmpty>
                  <ComboboxList>
                    {(option: LocaleComboboxItem) => (
                      <ComboboxItem key={option.value} value={option}>
                        {option.label}
                      </ComboboxItem>
                    )}
                  </ComboboxList>
                </ComboboxContent>
              </Combobox>
              {fallback ? (
                <PreferenceStatus
                  id={statusId}
                  fallbackValue={t(fallback.messageKey)}
                />
              ) : null}
              {fieldState.invalid ? (
                <FieldError id={errorId} errors={[fieldState.error]} />
              ) : null}
            </Field>
          );
        }}
      />
    </TimeRegionPreferenceRow>
  );
};

/** Start-of-week Select controlled by react-hook-form. */
export const TimeRegionStartOfWeekField = ({
  handle,
}: {
  handle: FormHandle;
}) => {
  const t = useTranslation();
  const startOfWeekOptions = useMemo(
    () => getWorkspaceStartOfWeekOptions(),
    [],
  );
  const disabled = !handle.canUpdate;
  const status = getSaveStatus(handle, "startOfWeek");

  return (
    <TimeRegionPreferenceRow
      fieldId="workspace-start-of-week"
      labelId="workspace-start-of-week-label"
      helperId="workspace-start-of-week-helper"
      label={t("workspaceSettings.timeRegion.startOfWeek.label")}
      helper={t("workspaceSettings.timeRegion.startOfWeek.helper")}
      status={renderSaveStatus(status, t("workspaceSettings.timeRegion.saved"))}
    >
      <Controller
        control={handle.form.control}
        name="startOfWeek"
        render={({ field, fieldState }) => {
          const fallback = resolveTimeRegionFallback(
            "startOfWeek",
            field.value,
          );
          const statusId = "workspace-start-of-week-preference-status";
          const errorId = "workspace-start-of-week-error";
          const fieldDisabled =
            disabled || handle.savingField === "startOfWeek";
          const label = field.value
            ? t(
                startOfWeekOptions.find(
                  (option) => option.value === field.value,
                )?.labelKey ?? "workspaceSettings.timeRegion.startOfWeek.label",
              )
            : t("workspaceSettings.timeRegion.startOfWeek.fallback");

          return (
            <Field data-invalid={fieldState.invalid}>
              <Select
                value={field.value ?? DEFAULT_SELECT_VALUE}
                disabled={fieldDisabled}
                onValueChange={(next) => {
                  const value =
                    next === DEFAULT_SELECT_VALUE
                      ? null
                      : (next as WorkspaceStartOfWeekInput);
                  field.onChange(value);
                  handle.clearFieldFeedback("startOfWeek");
                  void handle.commitField("startOfWeek");
                }}
              >
                <SelectTrigger
                  id="workspace-start-of-week"
                  size="sm"
                  className="w-full border-border bg-surface shadow-none"
                  aria-invalid={fieldState.invalid}
                  aria-describedby={composeDescribedBy([
                    "workspace-start-of-week-helper",
                    fallback ? statusId : null,
                    fieldState.invalid ? errorId : null,
                  ])}
                >
                  <CalendarDaysIcon
                    aria-hidden="true"
                    className="size-4 text-text-3"
                  />
                  <SelectValue
                    placeholder={t(
                      "workspaceSettings.timeRegion.startOfWeek.fallback",
                    )}
                  >
                    {label}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={DEFAULT_SELECT_VALUE}>
                    {t("workspaceSettings.timeRegion.startOfWeek.fallback")}
                  </SelectItem>
                  {startOfWeekOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {t(option.labelKey)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fallback ? (
                <PreferenceStatus
                  id={statusId}
                  fallbackValue={t(fallback.messageKey)}
                />
              ) : null}
              {fieldState.invalid ? (
                <FieldError id={errorId} errors={[fieldState.error]} />
              ) : null}
            </Field>
          );
        }}
      />
    </TimeRegionPreferenceRow>
  );
};

const TimeRegionPreferenceRow = ({
  children,
  fieldId,
  helper,
  helperId,
  label,
  labelId,
  status,
}: {
  children: ReactNode;
  fieldId: string;
  helper: string;
  helperId: string;
  label: string;
  labelId: string;
  status: ReactNode;
}) => (
  <SettingsPanelRow aria-labelledby={labelId}>
    <SettingsPanelRowContent>
      <SettingsPanelRowLabel htmlFor={fieldId} id={labelId}>
        {label}
      </SettingsPanelRowLabel>
      <SettingsPanelRowDescription id={helperId}>
        {helper}
      </SettingsPanelRowDescription>
    </SettingsPanelRowContent>
    <SettingsPanelRowControl status={status}>
      {children}
    </SettingsPanelRowControl>
  </SettingsPanelRow>
);

const PreferenceStatus = ({
  fallbackValue,
  field,
  id,
  preview,
  timezone,
}: {
  fallbackValue?: string | null | undefined;
  field?: TimeRegionField | undefined;
  id: string;
  preview?: string | null | undefined;
  timezone?: string | null | undefined;
}) => {
  const t = useTranslation();
  const label =
    fallbackValue ??
    (field === "defaultTimezone" && preview && timezone
      ? t("workspaceSettings.timeRegion.defaultTimezone.preview", {
          time: preview,
          timezone,
        })
      : null);

  if (!label) return null;

  return (
    <p
      id={id}
      className="text-xs leading-normal text-text-3"
      role="status"
      aria-live="polite"
    >
      {label}
    </p>
  );
};
