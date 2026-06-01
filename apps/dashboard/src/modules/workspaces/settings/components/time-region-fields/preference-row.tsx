import {
  SettingsInlineStatus,
  type SettingsInlineStatusValue,
  SettingsPanelRow,
  SettingsPanelRowContent,
  SettingsPanelRowControl,
  SettingsPanelRowDescription,
  SettingsPanelRowLabel,
} from "@runsheet/ui/components/layout/settings-panel";
import type { ReactNode } from "react";
import type { TimeRegionField } from "@/modules/workspaces/settings/lib/time-region-preferences";
import type { TimeRegionFormHandle } from "./types";

export const getSaveStatus = (
  handle: TimeRegionFormHandle,
  field: TimeRegionField,
) =>
  handle.savingField === field
    ? ("saving" as const)
    : handle.savedField === field
      ? ("saved" as const)
      : null;

export const renderSaveStatus = (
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

export const TimeRegionPreferenceRow = ({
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
