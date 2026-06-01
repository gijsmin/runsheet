import { useTranslation } from "@runsheet/i18n";
import { XIcon } from "lucide-react";
import type { WorkspaceActivityFilterChip } from "@/modules/workspaces/activity/lib/activity-feed";
import { splitWorkspaceActivityFilterChipLabel } from "@/modules/workspaces/activity/lib/activity-filter-controls";

export const ActiveFilterChips = ({
  chips,
  onRemove,
  onClear,
}: {
  chips: readonly WorkspaceActivityFilterChip[];
  onRemove: (chip: WorkspaceActivityFilterChip) => void;
  onClear: () => void;
}) => {
  const t = useTranslation();
  const fallbackPrefix = t("workspaceActivity.filters.chips.fallbackPrefix");
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {chips.map((chip) => {
        const label = splitWorkspaceActivityFilterChipLabel(
          chip.label,
          fallbackPrefix,
        );
        return (
          <span
            key={chip.id}
            className="inline-flex h-7 max-w-[17rem] items-center gap-1 rounded-md bg-brand-soft px-2.5 text-xs"
          >
            <span className="shrink-0 text-text-3">{label.prefix}:</span>
            <span className="truncate font-medium text-brand-soft-fg">
              {label.value}
            </span>
            <button
              type="button"
              className="ml-1 inline-grid size-4 shrink-0 place-items-center rounded-sm text-brand-soft-fg hover:bg-brand/10 hover:text-foreground"
              aria-label={t("workspaceActivity.filters.chips.removeAria", {
                label: chip.label,
              })}
              onClick={() => onRemove(chip)}
            >
              <XIcon className="size-3" aria-hidden="true" />
            </button>
          </span>
        );
      })}
      <button
        type="button"
        className="ml-2 h-7 rounded-md px-1.5 text-text-3 text-xs hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-soft"
        onClick={onClear}
      >
        {t("workspaceActivity.filters.clear")}
      </button>
    </div>
  );
};
