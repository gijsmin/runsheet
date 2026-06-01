import type { useTimeRegionForm } from "@/modules/workspaces/settings/hooks/use-time-region-form";
import type { WorkspaceLocaleValue } from "@/modules/workspaces/settings/lib/time-region-preferences";

export const DEFAULT_SELECT_VALUE = "__default";

export type TimeRegionFormHandle = ReturnType<typeof useTimeRegionForm>;

export type LocaleComboboxItem = {
  label: string;
  value: WorkspaceLocaleValue;
};
