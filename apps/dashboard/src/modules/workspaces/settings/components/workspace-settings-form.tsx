import { useTranslation } from "@runsheet/i18n";
import { ConfirmDialog } from "@runsheet/ui/components/feedback/confirm-dialog";
import {
  SettingsPanel,
  SettingsPanelGroup,
  SettingsPanelHeader,
  SettingsPanelTitle,
} from "@runsheet/ui/components/layout/settings-panel";
import { UrlSlugPreview } from "@/components/data-display/url-slug-preview";
import { Form } from "@/components/form/form";
import type { WorkspaceSettingsRecord } from "@/modules/workspaces/settings/api/use-workspace-settings";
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

        <ConfirmDialog
          open={pendingSlugDecision !== null}
          onOpenChange={(nextOpen) => {
            if (!nextOpen) cancelSlugChange();
          }}
          title={t("workspaceSettings.identity.slug.confirmDialog.title")}
          description={t("workspaceSettings.identity.slug.confirmDialog.body")}
          cancelLabel={t(
            "workspaceSettings.identity.slug.confirmDialog.cancel",
          )}
          confirmLabel={t(
            "workspaceSettings.identity.slug.confirmDialog.confirm",
          )}
          confirming={savingField === "slug"}
          onConfirm={confirmSlugChange}
        >
          <UrlSlugPreview
            prefix="app.runsheet.events/"
            currentLabel={t(
              "workspaceSettings.identity.slug.confirmDialog.currentUrl",
            )}
            currentSlug={workspace.slug}
            newLabel={t("workspaceSettings.identity.slug.confirmDialog.newUrl")}
            newSlug={pendingSlugDecision?.value ?? ""}
            showFullUrlTitle
          />

          <p className="text-xs leading-5 text-text-3">
            {t(
              "workspaceSettings.identity.slug.confirmDialog.invitationLinksUnaffected",
            )}
          </p>
        </ConfirmDialog>
      </SettingsPanel>
    </Form>
  );
};
