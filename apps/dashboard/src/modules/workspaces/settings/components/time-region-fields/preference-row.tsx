import {
  SettingsPanelRow,
  SettingsPanelRowContent,
  SettingsPanelRowControl,
  SettingsPanelRowDescription,
  SettingsPanelRowLabel,
} from "@runsheet/ui/components/layout/settings-panel";
import type { ReactNode } from "react";
import {
  getAutosaveStatus,
  SettingsAutosaveStatus,
} from "@/components/settings/autosave-status";
import type { TimeRegionField } from "@/modules/workspaces/settings/lib/time-region-preferences";
import type { TimeRegionFormHandle } from "./types";

export const getSaveStatus = (
  handle: TimeRegionFormHandle,
  field: TimeRegionField,
) =>
  getAutosaveStatus({
    field,
    savedField: handle.savedField,
    savingField: handle.savingField,
  });

export const renderSaveStatus = (
  status: ReturnType<typeof getSaveStatus>,
  savedLabel: string,
) => (
  <SettingsAutosaveStatus savedLabel={savedLabel} status={status} />
);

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
