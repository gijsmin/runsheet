import { useTranslation } from "@runsheet/i18n";
import { Field, FieldError } from "@runsheet/ui/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import { CalendarDaysIcon } from "lucide-react";
import { useMemo } from "react";
import { Controller } from "react-hook-form";
import { composeDescribedBy } from "@/lib/aria";
import {
  getStartOfWeekLabelKey,
  getWorkspaceStartOfWeekOptions,
  resolveTimeRegionFallback,
  type WorkspaceStartOfWeekInput,
} from "@/modules/workspaces/settings/lib/time-region-preferences";
import {
  getSaveStatus,
  renderSaveStatus,
  TimeRegionPreferenceRow,
} from "./preference-row";
import { PreferenceStatus } from "./preference-status";
import { DEFAULT_SELECT_VALUE, type TimeRegionFormHandle } from "./types";

/** Start-of-week Select controlled by react-hook-form. */
export const TimeRegionStartOfWeekField = ({
  handle,
}: {
  handle: TimeRegionFormHandle;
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
          const label = t(getStartOfWeekLabelKey(field.value));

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
