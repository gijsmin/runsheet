import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@runsheet/ui/components/ui/popover";
import { cn } from "@runsheet/ui/lib/utils";
import { CalendarIcon, ChevronDownIcon } from "lucide-react";
import { useState } from "react";
import {
  applyWorkspaceActivityDatePreset,
  WORKSPACE_ACTIVITY_DATE_PRESETS,
  type WorkspaceActivityFilters,
  workspaceActivityDateRangeLabel,
} from "@/modules/workspaces/activity/lib/activity-feed";

export const DateRangeFilter = ({
  className,
  filters,
  onFiltersChange,
}: {
  className?: string | undefined;
  filters: WorkspaceActivityFilters;
  onFiltersChange: (filters: WorkspaceActivityFilters) => void;
}) => {
  const t = useTranslation();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({
    sinceDate: filters.sinceDate,
    untilDate: filters.untilDate,
  });
  const active = filters.sinceDate.length > 0 || filters.untilDate.length > 0;
  const label = workspaceActivityDateRangeLabel(filters);
  const draftLabel = workspaceActivityDateRangeLabel(draft);

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (nextOpen) {
          setDraft({
            sinceDate: filters.sinceDate,
            untilDate: filters.untilDate,
          });
        }
      }}
    >
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="sm"
            className={cn(
              "h-8 justify-start rounded-lg border-border-2 bg-surface px-2.5 text-text-2 text-xs shadow-xs",
              active &&
                "border-brand/30 bg-brand-soft text-brand-soft-fg hover:bg-brand-soft",
              className,
            )}
          />
        }
      >
        <CalendarIcon className="size-4" aria-hidden="true" />
        <span>{label}</span>
        <ChevronDownIcon className="ml-0.5 size-3.5 text-text-4" />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={6}
        className="w-[min(20rem,calc(100vw-1rem))] gap-2 rounded-lg p-2"
      >
        <div className="grid grid-cols-2 gap-1">
          {WORKSPACE_ACTIVITY_DATE_PRESETS.map((preset) => {
            const selected = draftLabel === preset.label;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={selected}
                className={cn(
                  "flex h-7 items-center rounded-md px-2 text-left text-text-2 text-xxs outline-none hover:bg-overlay-item-hover focus-visible:ring-2 focus-visible:ring-brand-soft",
                  selected && "bg-brand-soft text-brand-soft-fg",
                )}
                onClick={() => {
                  setDraft(applyWorkspaceActivityDatePreset(preset.id));
                }}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
        <div className="grid grid-cols-2 gap-2 border-border-1 border-t pt-2">
          <div className="grid gap-1">
            <span className="font-semibold text-or text-text-3 uppercase tracking-wider">
              {t("workspaceActivity.filters.dateRange.since")}
            </span>
            <DateInput
              ariaLabel={t("workspaceActivity.filters.dateRange.since")}
              value={draft.sinceDate}
              onChange={(sinceDate) => setDraft({ ...draft, sinceDate })}
            />
          </div>
          <div className="grid gap-1">
            <span className="font-semibold text-or text-text-3 uppercase tracking-wider">
              {t("workspaceActivity.filters.dateRange.until")}
            </span>
            <DateInput
              ariaLabel={t("workspaceActivity.filters.dateRange.until")}
              value={draft.untilDate}
              onChange={(untilDate) => setDraft({ ...draft, untilDate })}
            />
          </div>
        </div>
        <div className="flex justify-end gap-1.5 border-border-1 border-t pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 px-3 text-xxs"
            onClick={() => {
              onFiltersChange({ ...filters, sinceDate: "", untilDate: "" });
              setOpen(false);
            }}
          >
            {t("workspaceActivity.filters.dateRange.reset")}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 px-3 font-semibold text-foreground text-xxs"
            onClick={() => {
              onFiltersChange({ ...filters, ...draft });
              setOpen(false);
            }}
          >
            {t("workspaceActivity.filters.dateRange.apply")}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
};

const DateInput = ({
  ariaLabel,
  value,
  onChange,
}: {
  ariaLabel: string;
  value: string;
  onChange: (value: string) => void;
}) => (
  <input
    type="date"
    aria-label={ariaLabel}
    value={value}
    className="h-8 min-w-0 rounded-md border border-border-2 bg-background px-2 font-mono text-foreground text-xxs outline-none hover:border-border-3 focus:border-brand focus:ring-2 focus:ring-brand-soft"
    onChange={(event) => onChange(event.currentTarget.value)}
  />
);
