import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import { Input } from "@runsheet/ui/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@runsheet/ui/components/ui/popover";
import { cn } from "@runsheet/ui/lib/utils";
import { CheckIcon, ChevronDownIcon, PlusIcon, SearchIcon } from "lucide-react";
import { AssignedItemsSummaryLine } from "@/modules/attendees/components/assigned-items/assigned-items-summary-line";
import {
  ASSIGNED_ITEM_FILTER_CHIPS,
  ASSIGNED_ITEM_MORE_FILTERS,
} from "@/modules/attendees/lib/assigned-items-constants";
import type {
  AssignedItemsFilter,
  AssignedItemsFilterKey,
  AssignedItemsSummary,
  EventDateOption,
} from "@/modules/attendees/lib/assigned-items-types";

export type FilterChipCounts = Partial<Record<AssignedItemsFilterKey, number>>;

/**
 * Items-tab toolbar: search, filter chips (All / Pending review / Approved /
 * Declined / Downloadable / Date / More), the Assign button, and the summary
 * line. Status chips are mutually exclusive; Date filters by event date; More
 * holds the secondary Revoked view.
 */
export const AssignedItemsToolbar = ({
  filter,
  onFilterChange,
  counts,
  summary,
  eventDates,
  showIssuedChip,
  showDownloadableChip,
  canAssign,
  onAssign,
}: {
  filter: AssignedItemsFilter;
  onFilterChange: (next: AssignedItemsFilter) => void;
  counts: FilterChipCounts;
  summary: AssignedItemsSummary;
  eventDates: readonly EventDateOption[];
  showIssuedChip: boolean;
  showDownloadableChip: boolean;
  canAssign: boolean;
  onAssign: () => void;
}) => {
  const t = useTranslation();

  const setStatus = (status: AssignedItemsFilterKey) =>
    onFilterChange({ ...filter, status });

  return (
    <div>
      <div className="flex items-center gap-2 px-4 pt-3 pb-2.5">
        <div className="relative min-w-0 flex-1">
          <SearchIcon
            className="-translate-y-1/2 absolute top-1/2 left-2.5 size-3.5 text-text-3"
            aria-hidden
          />
          <Input
            size="sm"
            value={filter.search}
            onChange={(event) =>
              onFilterChange({ ...filter, search: event.target.value })
            }
            placeholder={t("attendees.items.searchPlaceholder")}
            aria-label={t("attendees.items.searchPlaceholder")}
            className="pl-8"
          />
        </div>
        {canAssign ? (
          <Button type="button" size="sm" onClick={onAssign}>
            <PlusIcon data-icon="inline-start" aria-hidden />
            {t("attendees.items.assign")}
          </Button>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-1.5 px-4 pb-2.5">
        {ASSIGNED_ITEM_FILTER_CHIPS.filter((chip) => {
          if (chip.key === "downloadable") return showDownloadableChip;
          if (chip.key === "issued") return showIssuedChip;
          return true;
        }).map((chip) => (
          <FilterChip
            key={chip.key}
            label={t(chip.labelKey as TranslationKey)}
            count={counts[chip.key]}
            active={filter.status === chip.key}
            onClick={() => setStatus(chip.key)}
          />
        ))}

        <DateFilterChip
          eventDates={eventDates}
          selected={filter.eventDateIds}
          onChange={(eventDateIds) =>
            onFilterChange({ ...filter, eventDateIds })
          }
        />

        <MoreFilterMenu
          status={filter.status}
          showIssuedChip={showIssuedChip}
          onStatusChange={setStatus}
        />
      </div>

      <div className="px-4 pb-2">
        <AssignedItemsSummaryLine summary={summary} showingPrefix />
      </div>
    </div>
  );
};

const FilterChip = ({
  label,
  count,
  active,
  onClick,
}: {
  label: string;
  count?: number | undefined;
  active: boolean;
  onClick: () => void;
}) => (
  <button
    type="button"
    aria-pressed={active}
    onClick={onClick}
    className={cn(
      "inline-flex h-6 items-center gap-1.5 rounded-full border px-[9px] font-medium text-[11px] transition-colors",
      active
        ? "border-foreground bg-foreground text-background"
        : "border-border-2 bg-background text-text-2 hover:bg-hover",
    )}
  >
    {label}
    {typeof count === "number" && count > 0 ? (
      <span
        className={cn(
          "font-mono text-[10px]",
          active ? "text-background/70" : "text-text-3",
        )}
      >
        {count}
      </span>
    ) : null}
  </button>
);

const DateFilterChip = ({
  eventDates,
  selected,
  onChange,
}: {
  eventDates: readonly EventDateOption[];
  selected: readonly string[];
  onChange: (next: string[]) => void;
}) => {
  const t = useTranslation();
  if (eventDates.length === 0) return null;
  const active = selected.length > 0;
  const toggle = (id: string) =>
    onChange(
      selected.includes(id)
        ? selected.filter((value) => value !== id)
        : [...selected, id],
    );
  return (
    <Popover>
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-pressed={active}
            className={cn(
              "inline-flex h-6 items-center gap-1 rounded-full border px-[9px] font-medium text-[11px] transition-colors",
              active
                ? "border-foreground bg-foreground text-background"
                : "border-border-2 bg-background text-text-2 hover:bg-hover",
            )}
          />
        }
      >
        {t("attendees.items.dateFilter")}
        {active ? (
          <span className="font-mono text-[10px] text-background/70">
            {selected.length}
          </span>
        ) : (
          <ChevronDownIcon className="size-2.5 opacity-60" aria-hidden />
        )}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-56 p-1">
        <ul className="flex max-h-64 flex-col overflow-y-auto">
          {eventDates.map((date) => {
            const on = selected.includes(date.id);
            return (
              <li key={date.id}>
                <button
                  type="button"
                  onClick={() => toggle(date.id)}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-hover"
                >
                  <span
                    className={cn(
                      "grid size-4 shrink-0 place-items-center rounded border",
                      on
                        ? "border-brand bg-brand text-white"
                        : "border-border-3",
                    )}
                    aria-hidden
                  >
                    {on ? <CheckIcon className="size-3" /> : null}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{date.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </PopoverContent>
    </Popover>
  );
};

const MoreFilterMenu = ({
  status,
  showIssuedChip,
  onStatusChange,
}: {
  status: AssignedItemsFilterKey;
  showIssuedChip: boolean;
  onStatusChange: (status: AssignedItemsFilterKey) => void;
}) => {
  const t = useTranslation();
  const filters = ASSIGNED_ITEM_MORE_FILTERS.filter(
    (filter) => filter.key !== "issued" || showIssuedChip,
  );
  const active = filters.some((filter) => filter.key === status);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            aria-pressed={active}
            className={cn(
              "inline-flex h-6 items-center gap-1 rounded-full border px-[9px] font-medium text-[11px] transition-colors",
              active
                ? "border-foreground bg-foreground text-background"
                : "border-border-2 bg-background text-text-2 hover:bg-hover",
            )}
          />
        }
      >
        {t("attendees.items.more")}
        <ChevronDownIcon className="size-2.5 opacity-60" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {filters.map((filter) => (
          <DropdownMenuCheckboxItem
            key={filter.key}
            checked={status === filter.key}
            onCheckedChange={(checked) =>
              onStatusChange(checked ? filter.key : "all")
            }
          >
            {t(filter.labelKey as TranslationKey)}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
