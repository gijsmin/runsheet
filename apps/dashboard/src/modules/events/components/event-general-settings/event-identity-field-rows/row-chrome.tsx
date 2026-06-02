import { useTranslation } from "@runsheet/i18n";
import {
  SettingsPanelRowContent,
  SettingsPanelRowDescription,
  SettingsPanelRowLabel,
} from "@runsheet/ui/components/layout/settings-panel";
import {
  getAutosaveStatus,
  SettingsAutosaveStatus,
} from "@/components/settings/autosave-status";
import type {
  EventSettingsField,
  EventSettingsSaveStatus,
} from "@/modules/events/lib/event-settings-autosave";
import type { EventIdentityFormState } from "./types";

export const EventIdentityRowText = ({
  field,
  htmlFor,
}: {
  field: EventSettingsField;
  htmlFor: string;
}) => {
  const t = useTranslation();
  return (
    <SettingsPanelRowContent>
      <SettingsPanelRowLabel htmlFor={htmlFor}>
        {t(`events.settings.general.identity.${field}.label`)}
      </SettingsPanelRowLabel>
      <SettingsPanelRowDescription>
        {t(`events.settings.general.identity.${field}.helper`)}
      </SettingsPanelRowDescription>
    </SettingsPanelRowContent>
  );
};

export const statusFor = (
  formState: EventIdentityFormState,
  field: EventSettingsField,
): EventSettingsSaveStatus =>
  getAutosaveStatus({
    field,
    savedField: formState.savedField,
    savingField: formState.savingField,
  });

export const renderSaveStatus = (
  t: ReturnType<typeof useTranslation>,
  value: EventSettingsSaveStatus,
) => {
  if (!value) return null;
  return (
    <SettingsAutosaveStatus
      savedLabel={t("events.settings.general.saved")}
      status={value}
    />
  );
};
