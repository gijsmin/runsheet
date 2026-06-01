import { useTranslation } from "@runsheet/i18n";
import { XIcon } from "lucide-react";
import type { AttendeeFilterChip } from "@/modules/attendees/lib/attendee-filter-chips";
import type {
  AttendeeListSearch,
  AttendeeStatusFilter,
} from "@/modules/attendees/lib/attendee-list-search";
import { DEFAULT_ATTENDEE_LIST_SEARCH } from "@/modules/attendees/lib/attendee-list-search";

type FilterChipsRowProps = {
  chips: readonly AttendeeFilterChip[];
  status: AttendeeStatusFilter;
  visibleCount: number;
  totalCount: number | null;
  onSearchChange: (search: AttendeeListSearch) => void;
};

/** Renders active filter chips and the attendee match summary. */
export const FilterChipsRow = ({
  chips,
  status,
  visibleCount,
  totalCount,
  onSearchChange,
}: FilterChipsRowProps) => {
  const t = useTranslation();
  const total = totalCount ?? visibleCount;
  return (
    <div className="flex min-h-10 flex-wrap items-center gap-2 border-border-1 border-t bg-surface-2 px-3 py-2 sm:px-4">
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
        {chips.map((chip) => (
          <button
            key={chip.key}
            type="button"
            className="inline-flex h-6 max-w-full items-center gap-1.5 rounded-full border border-border-2 bg-surface py-0 pr-1 pl-2.5 text-xs transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-soft"
            aria-label={t("attendees.filters.removeChip", {
              label: chip.label,
              value: chip.value,
            })}
            onClick={() => onSearchChange(chip.nextSearch)}
          >
            <span
              aria-hidden="true"
              className={`size-[7px] shrink-0 rounded-full ${chipDotClass(chip, status)}`}
            />
            <span className="shrink-0 text-text-3">{chip.label}:</span>
            <span className="min-w-0 truncate text-foreground">
              {chip.value}
            </span>
            <span className="grid size-4 shrink-0 place-items-center rounded-full text-text-3 transition-colors hover:text-foreground">
              <XIcon className="size-3" aria-hidden="true" />
            </span>
          </button>
        ))}
        {chips.length === 0 ? (
          <span className="text-text-3 text-xs">
            {t("attendees.filters.noActiveFilters")}
          </span>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center gap-2 text-text-3 text-xs">
        <span className="tabular-nums">
          {t("attendees.filters.matchSummaryNoFilters", {
            matches: visibleCount,
            total,
          })}
        </span>
        {chips.length > 0 ? (
          <button
            type="button"
            className="rounded-md px-1.5 py-0.5 font-medium text-text-2 hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-soft"
            onClick={() => onSearchChange(DEFAULT_ATTENDEE_LIST_SEARCH)}
          >
            {t("attendees.filters.clearAll")}
          </button>
        ) : null}
      </div>
    </div>
  );
};

/** Leading category dot for a filter chip. */
const chipDotClass = (
  chip: AttendeeFilterChip,
  status: AttendeeStatusFilter,
): string => {
  if (chip.key !== "status") return "bg-text-4";
  switch (status) {
    case "PENDING":
      return "bg-status-yellow";
    case "APPROVED":
      return "bg-status-green";
    case "DECLINED":
      return "bg-status-red";
    default:
      return "bg-text-4";
  }
};
