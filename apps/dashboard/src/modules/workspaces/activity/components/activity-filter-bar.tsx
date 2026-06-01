import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@runsheet/ui/components/ui/popover";
import { Switch } from "@runsheet/ui/components/ui/switch";
import { cn } from "@runsheet/ui/lib/utils";
import {
  CalendarIcon,
  ChevronDownIcon,
  ListFilterIcon,
  UsersIcon,
  XIcon,
} from "lucide-react";
import {
  type ReactNode,
  type Ref,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import type { ActorOption } from "@/modules/workspaces/activity/components/activity-row";
import {
  ACTIVITY_TYPE_FILTERS,
  applyWorkspaceActivityDatePreset,
  WORKSPACE_ACTIVITY_DATE_PRESETS,
  type WorkspaceActivityFilterChip,
  type WorkspaceActivityFilters,
  workspaceActivityDateRangeLabel,
} from "@/modules/workspaces/activity/lib/activity-feed";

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
          "flex h-8 items-center gap-2 rounded-lg border border-border-2 bg-surface px-2.5 text-xs text-text-2 shadow-xs",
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

const MultiSelectFilter = ({
  className,
  emptyLabel,
  icon,
  label,
  triggerRef,
  values,
  options,
  onValuesChange,
}: {
  className?: string | undefined;
  emptyLabel: string;
  icon: ReactNode;
  label: string;
  triggerRef?: Ref<HTMLButtonElement> | undefined;
  values: readonly string[];
  options: readonly { value: string; label: string }[];
  onValuesChange: (values: string[]) => void;
}) => (
  <DropdownMenu>
    <DropdownMenuTrigger
      render={
        <Button
          ref={triggerRef}
          type="button"
          variant="outline"
          size="sm"
          className={cn(
            "h-8 justify-start rounded-lg border-border-2 bg-surface px-2.5 text-xs text-text-2 shadow-xs",
            values.length > 0 &&
              "border-brand/30 bg-brand-soft text-brand-soft-fg hover:bg-brand-soft",
            className,
          )}
        />
      }
    >
      <span className="flex size-4 shrink-0 items-center justify-center [&_svg]:size-3.5">
        {icon}
      </span>
      <span className="min-w-0 truncate">{label}</span>
      {values.length > 0 ? (
        <span className="grid size-[18px] place-items-center rounded-md bg-brand font-semibold text-or text-primary-foreground">
          {values.length}
        </span>
      ) : null}
      <ChevronDownIcon className="ml-0.5 size-3.5 text-text-4" />
    </DropdownMenuTrigger>
    <DropdownMenuContent align="start" className="w-64 rounded-xl p-1.5">
      <DropdownMenuGroup>
        <DropdownMenuLabel>{label}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {options.length === 0 ? (
          <div className="px-2 py-2 text-xs text-text-3">{emptyLabel}</div>
        ) : (
          options.map((option) => (
            <DropdownMenuCheckboxItem
              key={option.value}
              checked={values.includes(option.value)}
              className="rounded-lg px-2 py-1.5 text-xs"
              onCheckedChange={() => {
                onValuesChange(toggleValue(values, option.value));
              }}
            >
              <span className="truncate">{option.label}</span>
            </DropdownMenuCheckboxItem>
          ))
        )}
      </DropdownMenuGroup>
    </DropdownMenuContent>
  </DropdownMenu>
);

const DateRangeFilter = ({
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
              "h-8 justify-start rounded-lg border-border-2 bg-surface px-2.5 text-xs text-text-2 shadow-xs",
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
                  "flex h-7 items-center rounded-md px-2 text-left text-xxs text-text-2 outline-none hover:bg-overlay-item-hover focus-visible:ring-2 focus-visible:ring-brand-soft",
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
            <span className="text-or font-semibold text-text-3 uppercase tracking-wider">
              {t("workspaceActivity.filters.dateRange.since")}
            </span>
            <DateInput
              ariaLabel={t("workspaceActivity.filters.dateRange.since")}
              value={draft.sinceDate}
              onChange={(sinceDate) => setDraft({ ...draft, sinceDate })}
            />
          </div>
          <div className="grid gap-1">
            <span className="text-or font-semibold text-text-3 uppercase tracking-wider">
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
            className="h-7 px-3 text-xxs font-semibold text-foreground"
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
    className="h-8 min-w-0 rounded-md border border-border-2 bg-background px-2 font-mono text-xxs text-foreground outline-none hover:border-border-3 focus:border-brand focus:ring-2 focus:ring-brand-soft"
    onChange={(event) => onChange(event.currentTarget.value)}
  />
);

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
        const label = splitFilterChipLabel(chip.label, fallbackPrefix);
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
        className="ml-2 h-7 rounded-md px-1.5 text-xs text-text-3 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-soft"
        onClick={onClear}
      >
        {t("workspaceActivity.filters.clear")}
      </button>
    </div>
  );
};

const splitFilterChipLabel = (
  label: string,
  fallbackPrefix: string,
): { prefix: string; value: string } => {
  const separator = label.indexOf(": ");
  if (separator === -1) return { prefix: fallbackPrefix, value: label };
  return {
    prefix: label.slice(0, separator),
    value: label.slice(separator + 2),
  };
};

const toggleValue = (values: readonly string[], value: string): string[] =>
  values.includes(value)
    ? values.filter((candidate) => candidate !== value)
    : [...values, value];
