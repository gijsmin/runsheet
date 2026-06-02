import { useTranslation } from "@runsheet/i18n";
import {
  SettingsInlineStatus,
  SettingsPanelRowContent,
  SettingsPanelRowDescription,
  SettingsPanelRowLabel,
} from "@runsheet/ui/components/layout/settings-panel";
import {
  type EventSettingsField,
  type EventSettingsSaveStatus,
  getEventSettingsSaveStatus,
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
  getEventSettingsSaveStatus({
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
    <SettingsInlineStatus status={value}>
      {value !== "saving" && t("events.settings.general.saved")}
    </SettingsInlineStatus>
  );
};
