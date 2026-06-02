import { useTranslation } from "@runsheet/i18n";
import {
  SettingsPanelRow,
  SettingsPanelRowContent,
  SettingsPanelRowControl,
  SettingsPanelRowDescription,
  SettingsPanelRowLabel,
} from "@runsheet/ui/components/layout/settings-panel";
import { Field, FieldError } from "@runsheet/ui/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@runsheet/ui/components/ui/input-group";
import { Controller, type UseFormReturn } from "react-hook-form";
import {
  getAutosaveStatus,
  SettingsAutosaveStatus,
} from "@/components/settings/autosave-status";
import { composeDescribedBy } from "@/lib/aria";
import type { WorkspaceSettingsFormValues } from "@/modules/workspaces/settings/hooks/use-workspace-settings-form";
import type { WorkspaceSettingsField } from "@/modules/workspaces/settings/lib/workspace-settings-autosave";
import { createWorkspaceSettingsKeyDownHandler } from "./utils";

export const WorkspaceSlugSettingsRow = ({
  clearFieldFeedback,
  commitField,
  disabled,
  form,
  resetField,
  savedField,
  savingField,
}: {
  clearFieldFeedback: (field: WorkspaceSettingsField) => void;
  commitField: (field: WorkspaceSettingsField) => void | Promise<void>;
  disabled: boolean;
  form: UseFormReturn<WorkspaceSettingsFormValues>;
  resetField: (field: WorkspaceSettingsField) => void;
  savedField: WorkspaceSettingsField | null;
  savingField: WorkspaceSettingsField | null;
}) => {
  const t = useTranslation();
  const status = getAutosaveStatus({ field: "slug", savedField, savingField });

  return (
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
        status={
          <SettingsAutosaveStatus
            savedLabel={t("workspaceSettings.identity.saved")}
            status={status}
          />
        }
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
                  className="border-border-1 border-r bg-surface py-0 pr-2 pl-2.5 font-normal text-text-3 text-xs"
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
                    fieldState.invalid ? "workspace-settings-slug-error" : null,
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
                  onKeyDown={createWorkspaceSettingsKeyDownHandler({
                    commitField,
                    field: "slug",
                    resetField,
                  })}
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
  );
};
