import { useTranslation } from "@runsheet/i18n";
import {
  SettingsPanel,
  SettingsPanelGroup,
  SettingsPanelHeader,
  SettingsPanelTitle,
} from "@runsheet/ui/components/layout/settings-panel";
import { Form } from "@/components/form/form";
import type { WorkspaceSettingsRecord } from "@/modules/workspaces/settings/api/use-workspace-settings";
import { SlugChangeConfirmDialog } from "@/modules/workspaces/settings/components/slug-change-confirm-dialog";
import { WorkspaceLogoPreviewRow } from "@/modules/workspaces/settings/components/workspace-settings-form/logo-row";
import { WorkspaceNameSettingsRow } from "@/modules/workspaces/settings/components/workspace-settings-form/name-row";
import { WorkspaceSlugSettingsRow } from "@/modules/workspaces/settings/components/workspace-settings-form/slug-row";
import { useWorkspaceSettingsForm } from "@/modules/workspaces/settings/hooks/use-workspace-settings-form";

type WorkspaceSettingsFormProps = {
  readOnly?: boolean | undefined;
  workspace: WorkspaceSettingsRecord;
};

/** Workspace settings form with field-level autosave for editable settings. */
export const WorkspaceSettingsForm = ({
  readOnly,
  workspace,
}: WorkspaceSettingsFormProps) => {
  const t = useTranslation();
  const {
    canUpdate,
    cancelSlugChange,
    clearFieldFeedback,
    commitField,
    confirmSlugChange,
    form,
    pendingSlugDecision,
    resetField,
    savedField,
    savingField,
  } = useWorkspaceSettingsForm({
    readOnly,
    workspace,
  });
  const disabled = !canUpdate;

  return (
    <Form form={form} onSubmit={async () => undefined} className="contents">
      <SettingsPanel aria-labelledby="workspace-settings-heading">
        <SettingsPanelHeader>
          <SettingsPanelTitle id="workspace-settings-heading">
            {t("workspaceSettings.identity.title")}
          </SettingsPanelTitle>
        </SettingsPanelHeader>

        <SettingsPanelGroup>
          <WorkspaceLogoPreviewRow readOnly={readOnly} workspace={workspace} />
          <WorkspaceNameSettingsRow
            clearFieldFeedback={clearFieldFeedback}
            commitField={commitField}
            disabled={disabled}
            form={form}
            resetField={resetField}
            savedField={savedField}
            savingField={savingField}
          />
          <WorkspaceSlugSettingsRow
            clearFieldFeedback={clearFieldFeedback}
            commitField={commitField}
            disabled={disabled}
            form={form}
            resetField={resetField}
            savedField={savedField}
            savingField={savingField}
          />
        </SettingsPanelGroup>

        <SlugChangeConfirmDialog
          open={pendingSlugDecision !== null}
          oldSlug={workspace.slug}
          newSlug={pendingSlugDecision?.value ?? ""}
          isSubmitting={savingField === "slug"}
          onCancel={cancelSlugChange}
          onConfirm={confirmSlugChange}
        />
      </SettingsPanel>
    </Form>
  );
};
