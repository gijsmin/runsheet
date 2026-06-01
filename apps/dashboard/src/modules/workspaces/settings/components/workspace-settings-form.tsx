import { useTranslation } from "@runsheet/i18n";
import {
  SettingsInlineStatus,
  type SettingsInlineStatusValue,
  SettingsPanel,
  SettingsPanelGroup,
  SettingsPanelHeader,
  SettingsPanelRow,
  SettingsPanelRowContent,
  SettingsPanelRowControl,
  SettingsPanelRowDescription,
  SettingsPanelRowLabel,
  SettingsPanelTitle,
} from "@runsheet/ui/components/layout/settings-panel";
import { Field, FieldError } from "@runsheet/ui/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@runsheet/ui/components/ui/input-group";
import { type KeyboardEvent, useCallback } from "react";
import { Controller } from "react-hook-form";
import { Form } from "@/components/form/form";
import type { WorkspaceSettingsRecord } from "@/modules/workspaces/settings/api/use-workspace-settings";
import { SlugChangeConfirmDialog } from "@/modules/workspaces/settings/components/slug-change-confirm-dialog";
import { WorkspaceLogoControl } from "@/modules/workspaces/settings/components/workspace-logo-control";
import { useWorkspaceSettingsForm } from "@/modules/workspaces/settings/hooks/use-workspace-settings-form";
import type { WorkspaceSettingsField } from "@/modules/workspaces/settings/lib/workspace-settings-autosave";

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

  const handleKeyDown = useCallback(
    (field: WorkspaceSettingsField) =>
      (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === "Enter") {
          event.preventDefault();
          void commitField(field);
        } else if (event.key === "Escape") {
          event.preventDefault();
          resetField(field);
        }
      },
    [commitField, resetField],
  );

  const renderSaveStatus = (status: SettingsInlineStatusValue) => {
    if (!status) return null;

    return (
      <SettingsInlineStatus status={status}>
        {status !== "saving" && t("workspaceSettings.identity.saved")}
      </SettingsInlineStatus>
    );
  };

  return (
    <Form form={form} onSubmit={async () => undefined} className="contents">
      <SettingsPanel aria-labelledby="workspace-settings-heading">
        <SettingsPanelHeader>
          <SettingsPanelTitle id="workspace-settings-heading">
            {t("workspaceSettings.identity.title")}
          </SettingsPanelTitle>
        </SettingsPanelHeader>

        <SettingsPanelGroup>
          <LogoPreviewRow readOnly={readOnly} workspace={workspace} />

          <SettingsPanelRow>
            <SettingsPanelRowContent>
              <SettingsPanelRowLabel htmlFor="workspace-settings-name">
                {t("workspaceSettings.identity.name.label")}
              </SettingsPanelRowLabel>
              <SettingsPanelRowDescription id="workspace-settings-name-helper">
                {t("workspaceSettings.identity.name.helper")}
              </SettingsPanelRowDescription>
            </SettingsPanelRowContent>
            <SettingsPanelRowControl
              controlClassName="md:max-w-55"
              statusClassName="md:right-57"
              status={renderSaveStatus(
                savingField === "name"
                  ? "saving"
                  : savedField === "name"
                    ? "saved"
                    : null,
              )}
            >
              <Controller
                control={form.control}
                name="name"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <InputGroup size="sm" className="border-border bg-surface">
                      <InputGroupInput
                        {...field}
                        id="workspace-settings-name"
                        autoComplete="organization"
                        aria-invalid={fieldState.invalid}
                        aria-describedby={composeDescribedBy([
                          "workspace-settings-name-helper",
                          fieldState.invalid
                            ? "workspace-settings-name-error"
                            : null,
                        ])}
                        readOnly={disabled || savingField === "name"}
                        onBlur={() => {
                          field.onBlur();
                          void commitField("name");
                        }}
                        onChange={(event) => {
                          field.onChange(event);
                          clearFieldFeedback("name");
                        }}
                        onKeyDown={handleKeyDown("name")}
                      />
                    </InputGroup>
                    {fieldState.invalid ? (
                      <FieldError
                        id="workspace-settings-name-error"
                        errors={[fieldState.error]}
                      />
                    ) : null}
                  </Field>
                )}
              />
            </SettingsPanelRowControl>
          </SettingsPanelRow>

          <SettingsPanelRow>
            <SettingsPanelRowContent>
              <SettingsPanelRowLabel htmlFor="workspace-settings-slug">
                {t("workspaceSettings.identity.slug.label")}
              </SettingsPanelRowLabel>
              <SettingsPanelRowDescription id="workspace-settings-slug-helper">
                {t("workspaceSettings.identity.slug.helper")}
              </SettingsPanelRowDescription>
            </SettingsPanelRowContent>
            <SettingsPanelRowControl
              status={renderSaveStatus(
                savingField === "slug"
                  ? "saving"
                  : savedField === "slug"
                    ? "saved"
                    : null,
              )}
            >
              <Controller
                control={form.control}
                name="slug"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <span id="workspace-settings-slug-host" className="sr-only">
                      {t("workspaceSettings.identity.slug.hostSr")}
                    </span>
                    <InputGroup size="sm" className="border-border bg-surface">
                      <InputGroupAddon
                        aria-hidden="true"
                        className="border-border-1 border-r bg-surface py-0 pl-2.5 pr-2 text-xs font-normal text-text-3"
                      >
                        {t("workspaceSettings.identity.slug.host")}
                      </InputGroupAddon>
                      <InputGroupInput
                        {...field}
                        id="workspace-settings-slug"
                        autoComplete="off"
                        aria-invalid={fieldState.invalid}
                        aria-describedby={composeDescribedBy([
                          "workspace-settings-slug-host",
                          "workspace-settings-slug-helper",
                          fieldState.invalid
                            ? "workspace-settings-slug-error"
                            : null,
                        ])}
                        className="pl-2 font-normal"
                        readOnly={disabled || savingField === "slug"}
                        onBlur={() => {
                          field.onBlur();
                          void commitField("slug");
                        }}
                        onChange={(event) => {
                          field.onChange(event);
                          clearFieldFeedback("slug");
                        }}
                        onKeyDown={handleKeyDown("slug")}
                      />
                    </InputGroup>
                    {fieldState.invalid ? (
                      <FieldError
                        id="workspace-settings-slug-error"
                        errors={[fieldState.error]}
                      />
                    ) : null}
                  </Field>
                )}
              />
            </SettingsPanelRowControl>
          </SettingsPanelRow>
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

const composeDescribedBy = (
  ids: Array<string | false | null | undefined>,
): string | undefined => {
  const describedBy = ids.filter(Boolean).join(" ");
  return describedBy.length > 0 ? describedBy : undefined;
};

const LogoPreviewRow = ({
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
