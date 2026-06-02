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

export const WorkspaceNameSettingsRow = ({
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
  const status = getAutosaveStatus({ field: "name", savedField, savingField });

  return (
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
        status={
          <SettingsAutosaveStatus
            savedLabel={t("workspaceSettings.identity.saved")}
            status={status}
          />
        }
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
                    fieldState.invalid ? "workspace-settings-name-error" : null,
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
                  onKeyDown={createWorkspaceSettingsKeyDownHandler({
                    commitField,
                    field: "name",
                    resetField,
                  })}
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
  );
};
