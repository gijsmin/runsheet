import { useTranslation } from "@runsheet/i18n";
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
import { ClockIcon } from "lucide-react";
import { Controller, useWatch } from "react-hook-form";
import { composeDescribedBy } from "@/lib/aria";
import {
  resolveTimeRegionFallback,
  resolveTimezonePreview,
} from "@/modules/workspaces/settings/lib/time-region-preferences";
import {
  getSaveStatus,
  renderSaveStatus,
  TimeRegionPreferenceRow,
} from "./preference-row";
import { PreferenceStatus } from "./preference-status";
import type { TimeRegionFormHandle } from "./types";

/** Timezone Combobox controlled by react-hook-form. Shows a live preview using the selected locale. */
export const TimeRegionTimezoneField = ({
  handle,
  timezoneOptions,
}: {
  handle: TimeRegionFormHandle;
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
