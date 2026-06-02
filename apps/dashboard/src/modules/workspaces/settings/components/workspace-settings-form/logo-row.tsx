import { useTranslation } from "@runsheet/i18n";
import {
  SettingsPanelRow,
  SettingsPanelRowContent,
  SettingsPanelRowControl,
  SettingsPanelRowDescription,
  SettingsPanelRowLabel,
} from "@runsheet/ui/components/layout/settings-panel";
import type { WorkspaceSettingsRecord } from "@/modules/workspaces/settings/api/use-workspace-settings";
import { WorkspaceLogoControl } from "@/modules/workspaces/settings/components/workspace-logo-control";

export const WorkspaceLogoPreviewRow = ({
  readOnly,
  workspace,
}: {
  readOnly?: boolean | undefined;
  workspace: WorkspaceSettingsRecord;
}) => {
  const t = useTranslation();

  return (
    <SettingsPanelRow controlFirstOnMobile>
      <SettingsPanelRowContent>
        <SettingsPanelRowLabel>
          {t("workspaceSettings.identity.logo.label")}
        </SettingsPanelRowLabel>
        <SettingsPanelRowDescription>
          {t("workspaceSettings.identity.logo.helper")}
        </SettingsPanelRowDescription>
      </SettingsPanelRowContent>
      <SettingsPanelRowControl>
        <WorkspaceLogoControl readOnly={readOnly} workspace={workspace} />
      </SettingsPanelRowControl>
    </SettingsPanelRow>
  );
};
