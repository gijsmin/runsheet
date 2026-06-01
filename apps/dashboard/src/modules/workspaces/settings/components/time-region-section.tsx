import { useTranslation } from "@runsheet/i18n";
import {
  SettingsPanel,
  SettingsPanelDescription,
  SettingsPanelGroup,
  SettingsPanelHeader,
  SettingsPanelTitle,
} from "@runsheet/ui/components/layout/settings-panel";
import { useMemo } from "react";
import { Form } from "@/components/form/form";
import { getTimezoneOptions } from "@/modules/account/lib/timezone-options";
import type { WorkspaceSettingsRecord } from "@/modules/workspaces/settings/api/use-workspace-settings";
import {
  TimeRegionLocaleField,
  TimeRegionStartOfWeekField,
  TimeRegionTimezoneField,
} from "@/modules/workspaces/settings/components/time-region-fields";
import { useTimeRegionForm } from "@/modules/workspaces/settings/hooks/use-time-region-form";

type TimeRegionSectionProps = {
  readOnly?: boolean | undefined;
  workspace: WorkspaceSettingsRecord;
};

/** Time & region controls for workspace-level preferences. */
export const TimeRegionSection = ({
  readOnly,
  workspace,
}: TimeRegionSectionProps) => {
  const t = useTranslation();
  const timezoneOptions = useMemo(() => getTimezoneOptions(), []);
  const handle = useTimeRegionForm({ readOnly, workspace });

  return (
    <Form
      form={handle.form}
      onSubmit={async () => undefined}
      className="contents"
    >
      <SettingsPanel aria-labelledby="workspace-time-region-heading">
        <SettingsPanelHeader>
          <SettingsPanelTitle id="workspace-time-region-heading">
            {t("workspaceSettings.timeRegion.title")}
          </SettingsPanelTitle>
          <SettingsPanelDescription>
            {t("workspaceSettings.timeRegion.subtitle")}
          </SettingsPanelDescription>
        </SettingsPanelHeader>

        <SettingsPanelGroup>
          <TimeRegionTimezoneField
            handle={handle}
            timezoneOptions={timezoneOptions}
          />
          <TimeRegionLocaleField handle={handle} />
          <TimeRegionStartOfWeekField handle={handle} />
        </SettingsPanelGroup>
      </SettingsPanel>
    </Form>
  );
};
