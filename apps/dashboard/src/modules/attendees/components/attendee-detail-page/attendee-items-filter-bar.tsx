import { Input } from "@runsheet/ui/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import { SearchIcon } from "lucide-react";
import type {
  AttendeeItemFilter,
  AttendeeItemFilterOptions,
  AttendeeItemStatusFilter,
} from "@/modules/attendees/lib/attendee-detail-item-filters";

/** Sentinel for the "all" option (Select values must be non-empty + unique). */
const ALL = "__all__";

type FilterOption = { value: string; label: string };

const STATUS_ITEMS: readonly FilterOption[] = [
  { value: "all", label: "All statuses" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
];

/**
 * One filter select. Base UI's `<SelectValue>` renders the raw value unless the
 * root `Select` is given an `items` (value→label) map, so we pass `items` and
 * render the options from the same list. Full-width on mobile; fixed on desktop.
 */
const FilterSelect = ({
  ariaLabel,
  value,
  items,
  onValueChange,
}: {
  ariaLabel: string;
  value: string;
  items: readonly FilterOption[];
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
      className="h-8 w-full text-xs sm:w-auto sm:min-w-32"
      aria-label={ariaLabel}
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
 * selects only render when the grouped data offers those options. Stacks
 * full-width on mobile; inline row on tablet and up. Stateless — the panel owns
 * the `filter` value and applies `filterAssignedItemGroups`.
 */
export const AttendeeItemsFilterBar = ({
  filter,
  options,
  onChange,
}: {
  filter: AttendeeItemFilter;
  options: AttendeeItemFilterOptions;
  onChange: (next: AttendeeItemFilter) => void;
}) => {
  const categoryItems: FilterOption[] = [
    { value: ALL, label: "All categories" },
    ...options.categories.map((category) => ({
      value: category,
      label: category,
    })),
  ];
  const dateItems: FilterOption[] = [
    { value: ALL, label: "All dates" },
    ...options.eventDates.map((date) => ({
      value: date.id,
      label: date.label,
    })),
  ];

  return (
    <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
      <div className="relative w-full sm:min-w-40 sm:flex-1">
        <SearchIcon
          className="-translate-y-1/2 absolute top-1/2 left-2.5 size-3.5 text-text-4"
          aria-hidden="true"
        />
        <Input
          value={filter.search}
          onChange={(event) =>
            onChange({ ...filter, search: event.target.value })
          }
          placeholder="Search items…"
          className="h-8 w-full pl-8 text-xs"
          aria-label="Search assigned items"
        />
      </div>

      <FilterSelect
        ariaLabel="Filter by status"
        value={filter.status}
        items={STATUS_ITEMS}
        onValueChange={(next) =>
          onChange({ ...filter, status: next as AttendeeItemStatusFilter })
        }
      />

      {options.categories.length > 0 ? (
        <FilterSelect
          ariaLabel="Filter by category"
          value={filter.categoryId ?? ALL}
          items={categoryItems}
          onValueChange={(next) =>
            onChange({ ...filter, categoryId: next === ALL ? null : next })
          }
        />
      ) : null}

      {options.eventDates.length > 0 ? (
        <FilterSelect
          ariaLabel="Filter by event date"
          value={filter.eventDateId ?? ALL}
          items={dateItems}
          onValueChange={(next) =>
            onChange({ ...filter, eventDateId: next === ALL ? null : next })
          }
        />
      ) : null}
    </div>
  );
};
