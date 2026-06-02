import {
  SettingsInlineStatus,
  type SettingsInlineStatusValue,
} from "@runsheet/ui/components/layout/settings-panel";

export type AutosaveField = string;

export const getAutosaveStatus = <Field extends AutosaveField>({
  field,
  savedField,
  savingField,
}: {
  field: Field;
  savedField: Field | null;
  savingField: Field | null;
}): SettingsInlineStatusValue => {
  if (savingField === field) return "saving";
  if (savedField === field) return "saved";
  return null;
};

export const SettingsAutosaveStatus = ({
  savedLabel,
  status,
}: {
  savedLabel: string;
  status: SettingsInlineStatusValue;
}) => {
  if (!status) return null;
  return (
    <SettingsInlineStatus status={status}>
      {status !== "saving" && savedLabel}
    </SettingsInlineStatus>
  );
};
