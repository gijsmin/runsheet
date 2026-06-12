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

/**
 * Compact filter bar for the Items tab (the Overview is never filtered). Search
 * by item name + status / category / event-date selects. Category and date
 * selects only render when the grouped data offers those options. Stateless —
 * the panel owns the `filter` value and applies `filterAssignedItemGroups`.
 */
export const AttendeeItemsFilterBar = ({
  filter,
  options,
  onChange,
}: {
  filter: AttendeeItemFilter;
  options: AttendeeItemFilterOptions;
  onChange: (next: AttendeeItemFilter) => void;
}) => (
  <div className="mb-3 flex flex-wrap items-center gap-2">
    <div className="relative min-w-40 flex-1">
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

    <Select
      value={filter.status}
      onValueChange={(next) =>
        onChange({ ...filter, status: next as AttendeeItemStatusFilter })
      }
    >
      <SelectTrigger
        className="h-8 min-w-32 text-xs"
        aria-label="Filter by status"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">All statuses</SelectItem>
        <SelectItem value="pending">Pending</SelectItem>
        <SelectItem value="approved">Approved</SelectItem>
      </SelectContent>
    </Select>

    {options.categories.length > 0 ? (
      <Select
        value={filter.categoryId ?? ALL}
        onValueChange={(next) =>
          onChange({ ...filter, categoryId: next === ALL ? null : next })
        }
      >
        <SelectTrigger
          className="h-8 min-w-32 text-xs"
          aria-label="Filter by category"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All categories</SelectItem>
          {options.categories.map((category) => (
            <SelectItem key={category} value={category}>
              {category}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    ) : null}

    {options.eventDates.length > 0 ? (
      <Select
        value={filter.eventDateId ?? ALL}
        onValueChange={(next) =>
          onChange({ ...filter, eventDateId: next === ALL ? null : next })
        }
      >
        <SelectTrigger
          className="h-8 min-w-32 text-xs"
          aria-label="Filter by event date"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All dates</SelectItem>
          {options.eventDates.map((date) => (
            <SelectItem key={date.id} value={date.id}>
              {date.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    ) : null}
  </div>
);
