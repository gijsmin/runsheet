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
import { LanguagesIcon } from "lucide-react";
import { useMemo } from "react";
import { Controller } from "react-hook-form";
import { composeDescribedBy } from "@/lib/aria";
import {
  getWorkspaceLocaleOptions,
  resolveTimeRegionFallback,
} from "@/modules/workspaces/settings/lib/time-region-preferences";
import {
  getSaveStatus,
  renderSaveStatus,
  TimeRegionPreferenceRow,
} from "./preference-row";
import { PreferenceStatus } from "./preference-status";
import type { LocaleComboboxItem, TimeRegionFormHandle } from "./types";

/** Locale Combobox controlled by react-hook-form. */
export const TimeRegionLocaleField = ({
  handle,
}: {
  handle: TimeRegionFormHandle;
}) => {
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
