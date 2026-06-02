import type { KeyboardEvent } from "react";
import type { WorkspaceSettingsField } from "@/modules/workspaces/settings/lib/workspace-settings-autosave";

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
