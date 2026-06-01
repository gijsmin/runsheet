import { useTranslation } from "@runsheet/i18n";
import { Switch } from "@runsheet/ui/components/ui/switch";
import { cn } from "@runsheet/ui/lib/utils";
import { ListFilterIcon, UsersIcon } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { DateRangeFilter } from "@/modules/workspaces/activity/components/activity-filter-bar/date-range-filter";
import { MultiSelectFilter } from "@/modules/workspaces/activity/components/activity-filter-bar/multi-select-filter";
import type { ActorOption } from "@/modules/workspaces/activity/components/activity-row";
import {
  ACTIVITY_TYPE_FILTERS,
  type WorkspaceActivityFilters,
} from "@/modules/workspaces/activity/lib/activity-feed";

export { ActiveFilterChips } from "@/modules/workspaces/activity/components/activity-filter-bar/active-filter-chips";

export const ActivityFilterControls = ({
  actorOptions,
  enableTypeShortcut = false,
  filters,
  fullWidth = false,
  onFiltersChange,
}: {
  actorOptions: readonly ActorOption[];
  enableTypeShortcut?: boolean | undefined;
  filters: WorkspaceActivityFilters;
  fullWidth?: boolean | undefined;
  onFiltersChange: (filters: WorkspaceActivityFilters) => void;
}) => {
  const t = useTranslation();
  const typeTriggerRef = useRef<HTMLButtonElement | null>(null);
  const eventScopedLabelId = useId();

  useEffect(() => {
    if (!enableTypeShortcut) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === "/" &&
        event.target instanceof HTMLElement &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(event.target.tagName)
      ) {
        event.preventDefault();
        typeTriggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [enableTypeShortcut]);

  return (
    <>
      <MultiSelectFilter
        className={fullWidth ? "w-full" : undefined}
        icon={<ListFilterIcon aria-hidden="true" />}
        label={t("workspaceActivity.filters.types.placeholder")}
        values={filters.types}
        options={ACTIVITY_TYPE_FILTERS.map((option) => ({
          value: option.id,
          label: option.label,
        }))}
        emptyLabel={t("workspaceActivity.filters.options.empty")}
        triggerRef={typeTriggerRef}
        onValuesChange={(types) => onFiltersChange({ ...filters, types })}
      />
      <MultiSelectFilter
        className={fullWidth ? "w-full" : undefined}
        icon={<UsersIcon aria-hidden="true" />}
        label={t("workspaceActivity.filters.actors.placeholder")}
        values={filters.actorUserIds}
        options={actorOptions.map((actor) => ({
          value: actor.id,
          label: actor.label,
        }))}
        emptyLabel={t("workspaceActivity.filters.actors.empty")}
        onValuesChange={(actorUserIds) =>
          onFiltersChange({ ...filters, actorUserIds })
        }
      />
      <DateRangeFilter
        className={fullWidth ? "w-full" : undefined}
        filters={filters}
        onFiltersChange={onFiltersChange}
      />
      <div
        className={cn(
          "flex h-8 items-center gap-2 rounded-lg border border-border-2 bg-surface px-2.5 text-text-2 text-xs shadow-xs",
          filters.includeEventScoped &&
            "border-brand/30 bg-brand-soft text-brand-soft-fg",
          fullWidth && "w-full justify-between",
        )}
      >
        <span id={eventScopedLabelId}>
          {t("workspaceActivity.filters.eventScoped.label")}
        </span>
        <Switch
          size="sm"
          aria-labelledby={eventScopedLabelId}
          checked={filters.includeEventScoped}
          onCheckedChange={(includeEventScoped) =>
            onFiltersChange({ ...filters, includeEventScoped })
          }
        />
      </div>
    </>
  );
};
