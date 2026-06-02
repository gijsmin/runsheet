import type { SettingsInlineStatusValue } from "@runsheet/ui/components/layout/settings-panel";
import type { KeyboardEvent } from "react";
import type { WorkspaceSettingsField } from "@/modules/workspaces/settings/lib/workspace-settings-autosave";

export const composeDescribedBy = (
  ids: Array<string | false | null | undefined>,
): string | undefined => {
  const describedBy = ids.filter(Boolean).join(" ");
  return describedBy.length > 0 ? describedBy : undefined;
};

export const statusFor = ({
  field,
  savedField,
  savingField,
}: {
  field: WorkspaceSettingsField;
  savedField: WorkspaceSettingsField | null;
  savingField: WorkspaceSettingsField | null;
}): SettingsInlineStatusValue => {
  if (savingField === field) return "saving";
  if (savedField === field) return "saved";
  return null;
};

export const createWorkspaceSettingsKeyDownHandler =
  ({
    commitField,
    field,
    resetField,
  }: {
    commitField: (field: WorkspaceSettingsField) => void | Promise<void>;
    field: WorkspaceSettingsField;
    resetField: (field: WorkspaceSettingsField) => void;
  }) =>
  (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      void commitField(field);
    } else if (event.key === "Escape") {
      event.preventDefault();
      resetField(field);
    }
  };
