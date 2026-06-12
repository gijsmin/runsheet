import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Input } from "@runsheet/ui/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import { cn } from "@runsheet/ui/lib/utils";
import { SearchIcon, XIcon } from "lucide-react";
import type {
  AttendeeItemFilter,
  AttendeeItemFilterOptions,
  AttendeeItemStatusFilter,
} from "@/modules/attendees/lib/attendee-detail-item-filters";

/** Sentinel for the "all" option (Select values must be non-empty + unique). */
const ALL = "__all__";

type FilterOption = { value: string; label: string };

/**
 * One filter select, sized to match the search input (`size="sm"` → h-8). Base
 * UI's `<SelectValue>` renders the raw value unless the root `Select` is given an
 * `items` (value→label) map, so we pass `items` and render the options from the
 * same list. Content-sized so it reads as a compact chip in the mobile scroll
 * row; `active` (a non-"all" selection) gets the brand-soft treatment shared with
 * the workspace multi-select filters.
 */
const FilterSelect = ({
  ariaLabel,
  value,
  items,
  active,
  onValueChange,
}: {
  ariaLabel: string;
  value: string;
  items: readonly FilterOption[];
  active: boolean;
  onValueChange: (next: string) => void;
}) => (
  <Select
    items={items}
    value={value}
    onValueChange={(next) => {
      if (next !== null) onValueChange(next);
    }}
  >
    <SelectTrigger
      size="sm"
      aria-label={ariaLabel}
      className={cn(
        "shrink-0 text-xs sm:min-w-32",
        active && "border-brand/30 bg-brand-soft text-brand-soft-fg",
      )}
    >
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      {items.map((option) => (
        <SelectItem key={option.value} value={option.value}>
          {option.label}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
);

/**
 * Compact filter bar for the Items tab (the Overview is never filtered). Search
 * by item name + status / category / event-date selects. Category and date
 * selects only render when the grouped data offers those options. On desktop the
 * search grows and the selects sit inline at a shared h-8 height (one clean row,
 * no horizontal scroll). On mobile the search is full-width and the selects drop
 * to a contained, horizontally-scrollable row of compact chips so the list still
 * starts high on the screen. Stateless — the panel owns the `filter` value and
 * applies `filterAssignedItemGroups`.
 */
export const AttendeeItemsFilterBar = ({
  filter,
  options,
  onChange,
  onClear,
}: {
  filter: AttendeeItemFilter;
  options: AttendeeItemFilterOptions;
  onChange: (next: AttendeeItemFilter) => void;
  /** Resets every filter dimension. Pass only when a filter is active. */
  onClear?: (() => void) | undefined;
}) => {
  const t = useTranslation();
  const statusItems: FilterOption[] = [
    { value: "all", label: t("attendees.detail.page.filterAllStatuses") },
    { value: "pending", label: t("attendees.detail.page.itemStatusPending") },
    {
      value: "approved",
      label: t("attendees.detail.page.itemStatusApproved"),
    },
  ];
  const categoryItems: FilterOption[] = [
    { value: ALL, label: t("attendees.detail.page.filterAllCategories") },
    ...options.categories.map((category) => ({
      value: category,
      label: category,
    })),
  ];
  const dateItems: FilterOption[] = [
    { value: ALL, label: t("attendees.detail.page.filterAllDates") },
    ...options.eventDates.map((date) => ({
      value: date.id,
      label: date.label,
    })),
  ];

  return (
    <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center">
      <div className="relative w-full sm:flex-1">
        <SearchIcon
          className="-translate-y-1/2 absolute top-1/2 left-2.5 size-3.5 text-text-4"
          aria-hidden="true"
        />
        <Input
          size="sm"
          value={filter.search}
          onChange={(event) =>
            onChange({ ...filter, search: event.target.value })
          }
          placeholder={t("attendees.detail.page.searchItemsPlaceholder")}
          className="pl-8"
          aria-label={t("attendees.detail.page.searchItemsAria")}
        />
      </div>

      <div className="flex items-center gap-2 overflow-x-auto sm:flex-wrap sm:overflow-visible">
        <FilterSelect
          ariaLabel={t("attendees.detail.page.filterByStatus")}
          value={filter.status}
          items={statusItems}
          active={filter.status !== "all"}
          onValueChange={(next) =>
            onChange({ ...filter, status: next as AttendeeItemStatusFilter })
          }
        />

        {options.categories.length > 0 ? (
          <FilterSelect
            ariaLabel={t("attendees.detail.page.filterByCategory")}
            value={filter.categoryId ?? ALL}
            items={categoryItems}
            active={filter.categoryId !== null}
            onValueChange={(next) =>
              onChange({ ...filter, categoryId: next === ALL ? null : next })
            }
          />
        ) : null}

        {options.eventDates.length > 0 ? (
          <FilterSelect
            ariaLabel={t("attendees.detail.page.filterByDate")}
            value={filter.eventDateId ?? ALL}
            items={dateItems}
            active={filter.eventDateId !== null}
            onValueChange={(next) =>
              onChange({ ...filter, eventDateId: next === ALL ? null : next })
            }
          />
        ) : null}

        {onClear ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClear}
            className="shrink-0 text-text-3 hover:text-foreground"
          >
            <XIcon className="size-3.5" aria-hidden="true" />
            {t("attendees.detail.page.clearFilters")}
          </Button>
        ) : null}
      </div>
    </div>
  );
};
