import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Input } from "@runsheet/ui/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@runsheet/ui/components/ui/popover";
import { cn } from "@runsheet/ui/lib/utils";
import { CheckIcon, ChevronDownIcon, SearchIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { DATE_CHIP_MAX } from "@/modules/attendees/lib/assigned-items-constants";
import type {
  EventDateOption,
  EventDateRangeOption,
} from "@/modules/attendees/lib/assigned-items-types";

type DateSelectorProps = {
  dates: readonly EventDateOption[];
  ranges?: readonly EventDateRangeOption[] | undefined;
  disabled?: boolean | undefined;
};

/**
 * Single-select event-date control (inline editor). Options come only from the
 * item's valid dates:
 * - 0 dates → renders nothing (caller hides the Date field).
 * - 1 date → read-only chip.
 * - 2–5 dates → chips.
 * - >5 dates → searchable dropdown.
 */
export const EventDateSelectorSingle = ({
  dates,
  ranges,
  disabled,
  value,
  onChange,
}: DateSelectorProps & {
  value: string | null;
  onChange: (next: string | null) => void;
}) => {
  if (dates.length === 0) return null;

  if (dates.length === 1) {
    const only = dates[0];
    return only ? <ReadOnlyDateChip date={only} /> : null;
  }

  if (dates.length <= DATE_CHIP_MAX) {
    return (
      <div className="flex flex-wrap gap-1.5">
        {dates.map((date) => (
          <DateChip
            key={date.id}
            date={date}
            selected={value === date.id}
            disabled={disabled}
            onClick={() => onChange(value === date.id ? null : date.id)}
          />
        ))}
      </div>
    );
  }

  return (
    <DateDropdown
      dates={dates}
      ranges={ranges}
      disabled={disabled}
      selected={value ? [value] : []}
      multi={false}
      onToggle={(id) => onChange(id)}
      onClear={() => onChange(null)}
    />
  );
};

/**
 * Multi-select event-date control (assign dialog). Renders inline (never a
 * popover):
 * - 0 dates → renders nothing.
 * - 1 date → read-only chip.
 * - 2–5 dates → chips.
 * - >5 dates → searchable grid with All / Show days / Clear and a selected count.
 */
export const EventDateSelectorMulti = ({
  dates,
  disabled,
  value,
  onChange,
}: Omit<DateSelectorProps, "ranges"> & {
  value: readonly string[];
  onChange: (next: string[]) => void;
}) => {
  if (dates.length === 0) return null;

  if (dates.length === 1) {
    const only = dates[0];
    return only ? <ReadOnlyDateChip date={only} /> : null;
  }

  const toggle = (id: string) =>
    onChange(
      value.includes(id) ? value.filter((v) => v !== id) : [...value, id],
    );

  if (dates.length <= DATE_CHIP_MAX) {
    return (
      <div className="flex flex-wrap gap-1.5">
        {dates.map((date) => (
          <DateChip
            key={date.id}
            date={date}
            selected={value.includes(date.id)}
            disabled={disabled}
            onClick={() => toggle(date.id)}
          />
        ))}
      </div>
    );
  }

  return (
    <DateGrid
      dates={dates}
      disabled={disabled}
      value={value}
      onToggle={toggle}
      onSelectAll={() => onChange(dates.map((date) => date.id))}
      onSelectShowDays={() =>
        onChange(dates.filter((date) => date.isShowDay).map((date) => date.id))
      }
      onClear={() => onChange([])}
    />
  );
};

/** Inline searchable date grid for the many-date assign case (matches design). */
const DateGrid = ({
  dates,
  disabled,
  value,
  onToggle,
  onSelectAll,
  onSelectShowDays,
  onClear,
}: {
  dates: readonly EventDateOption[];
  disabled?: boolean | undefined;
  value: readonly string[];
  onToggle: (id: string) => void;
  onSelectAll: () => void;
  onSelectShowDays: () => void;
  onClear: () => void;
}) => {
  const t = useTranslation();
  const [search, setSearch] = useState("");

  // "Show days" is a selection shortcut, not a visibility filter: the grid
  // always lists every available date; it just selects the show days.
  const showDayIds = useMemo(
    () => dates.filter((date) => date.isShowDay).map((date) => date.id),
    [dates],
  );
  const hasShowDays = showDayIds.length > 0;
  const showDaysActive =
    hasShowDays &&
    value.length === showDayIds.length &&
    showDayIds.every((id) => value.includes(id));

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return dates;
    return dates.filter(
      (date) =>
        (date.dayLabel ?? date.label).toLowerCase().includes(query) ||
        (date.weekday ?? "").toLowerCase().includes(query),
    );
  }, [dates, search]);

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center gap-2">
        {/* Full-width search on its own row on mobile; inline (flex-1) from sm up. */}
        <div className="relative w-full sm:w-auto sm:min-w-40 sm:flex-1">
          <SearchIcon
            className="-translate-y-1/2 absolute top-1/2 left-2.5 size-3.5 text-text-3"
            aria-hidden
          />
          <Input
            value={search}
            disabled={disabled}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("attendees.items.findDatePlaceholder")}
            className="h-9 w-full pl-8"
          />
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled}
          onClick={onSelectAll}
        >
          {t("attendees.items.dateAll")}
        </Button>
        {hasShowDays ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            aria-pressed={showDaysActive}
            onClick={onSelectShowDays}
            className={cn(
              showDaysActive &&
                "border-brand/60 bg-brand-soft text-brand-soft-fg hover:bg-brand-soft",
            )}
          >
            {t("attendees.items.dateShowDays")}
          </Button>
        ) : null}
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled}
          onClick={onClear}
        >
          {t("attendees.items.dateClearShort")}
        </Button>
        <span className="ml-auto shrink-0 text-text-3 text-xs">
          {t("attendees.items.selectedOfCount", {
            count: value.length,
            total: dates.length,
          })}
        </span>
      </div>

      {/* Chips hug their label and wrap, so the column count adapts to the date
          names (short dates pack tight; long named dates take the room they
          need) instead of being forced into a fixed grid. */}
      <div className="max-h-44 overflow-y-auto rounded-lg border border-border-2 bg-surface-2 p-1.5 sm:max-h-60">
        <div className="flex flex-wrap gap-1.5">
          {visible.map((date) => (
            <DateChip
              key={date.id}
              date={date}
              selected={value.includes(date.id)}
              disabled={disabled}
              onClick={() => onToggle(date.id)}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

/** The lone valid date for an item — non-interactive, shown selected. */
const ReadOnlyDateChip = ({ date }: { date: EventDateOption }) => (
  <span className="inline-flex items-center gap-2 rounded-lg border border-brand/40 bg-brand-soft px-2.5 py-1.5">
    <CheckSquare selected />
    {date.weekday ? (
      <span className="font-mono text-[10px] pt-0.5 text-brand-soft-fg uppercase tracking-wide">
        {date.weekday}
      </span>
    ) : null}
    <span className="font-medium text-[13px] text-brand-soft-fg">
      {date.dayLabel ?? date.label}
    </span>
  </span>
);

/** Design date chip: checkbox square + mono weekday + compact day label. */
const DateChip = ({
  date,
  selected,
  disabled,
  onClick,
  className,
}: {
  date: EventDateOption;
  selected: boolean;
  disabled?: boolean | undefined;
  onClick: () => void;
  className?: string | undefined;
}) => (
  <button
    type="button"
    disabled={disabled}
    aria-pressed={selected}
    aria-label={date.label}
    onClick={onClick}
    className={cn(
      "inline-flex items-center gap-2 whitespace-nowrap rounded-lg border px-2.5 py-1.5 transition-colors disabled:opacity-50",
      selected
        ? "border-brand/40 bg-brand-soft"
        : "border-border-2 bg-background hover:border-border-3",
      className,
    )}
  >
    <CheckSquare selected={selected} />
    {date.weekday ? (
      <span
        className={cn(
          "font-mono text-[10px] uppercase pt-0.5 tracking-wide",
          selected ? "text-brand-soft-fg" : "text-text-3",
        )}
      >
        {date.weekday}
      </span>
    ) : null}
    <span
      className={cn(
        "font-medium text-[13px]",
        selected ? "text-brand-soft-fg" : "text-foreground",
      )}
    >
      {date.dayLabel ?? date.label}
    </span>
  </button>
);

/** The checkbox indicator inside a date chip/cell. */
const CheckSquare = ({ selected }: { selected: boolean }) => (
  <span
    className={cn(
      "grid size-4 shrink-0 place-items-center rounded border",
      selected
        ? "border-brand bg-brand text-white"
        : "border-border-3 bg-background",
    )}
    aria-hidden
  >
    {selected ? <CheckIcon className="size-3" /> : null}
  </span>
);

const DateDropdown = ({
  dates,
  ranges,
  disabled,
  selected,
  multi,
  onToggle,
  onClear,
  onSelectRange,
}: DateSelectorProps & {
  selected: readonly string[];
  multi: boolean;
  onToggle: (id: string) => void;
  onClear: () => void;
  onSelectRange?: ((ids: readonly string[]) => void) | undefined;
}) => {
  const t = useTranslation();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return dates;
    return dates.filter(
      (date) =>
        date.label.toLowerCase().includes(query) ||
        (date.sublabel ?? "").toLowerCase().includes(query),
    );
  }, [dates, search]);

  const triggerLabel =
    selected.length === 0
      ? t("attendees.items.dateChoose")
      : selected.length === 1
        ? (dates.find((d) => d.id === selected[0])?.label ??
          t("attendees.items.dateSelectedCount", { count: selected.length }))
        : t("attendees.items.dateSelectedCount", { count: selected.length });

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            className="h-8 w-full justify-between font-normal text-text-2"
          />
        }
      >
        {triggerLabel}
        <ChevronDownIcon className="size-3.5 opacity-60" aria-hidden />
      </PopoverTrigger>
      <PopoverContent
        className="w-[var(--anchor-width)] min-w-64 p-0"
        align="start"
      >
        <div className="border-border-1 border-b p-2">
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("attendees.items.dateSearch")}
            size="sm"
            autoFocus
          />
        </div>
        <div className="max-h-64 overflow-y-auto p-1">
          <ul className="flex flex-col">
            {filtered.map((date) => {
              const isOn = selected.includes(date.id);
              return (
                <li key={date.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onToggle(date.id);
                      if (!multi) setOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-hover"
                  >
                    <span
                      className={cn(
                        "grid size-4 shrink-0 place-items-center rounded border",
                        isOn
                          ? "border-brand bg-brand text-white"
                          : "border-border-3",
                      )}
                      aria-hidden
                    >
                      {isOn ? <CheckIcon className="size-3" /> : null}
                    </span>
                    <span className="min-w-0 flex-1 truncate">
                      {date.label}
                    </span>
                    {date.sublabel ? (
                      <span className="shrink-0 text-text-3 text-xs">
                        {date.sublabel}
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>

          {multi && ranges && ranges.length > 0 ? (
            <>
              <div className="mt-1 px-2 pt-2 pb-1 font-medium text-[10.5px] text-text-3 uppercase tracking-wide">
                {t("attendees.items.dateRanges")}
              </div>
              {ranges.map((range) => (
                <button
                  key={range.id}
                  type="button"
                  onClick={() => onSelectRange?.(range.eventDateIds)}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-hover"
                >
                  <span className="min-w-0 flex-1 truncate">{range.label}</span>
                  {range.sublabel ? (
                    <span className="shrink-0 text-text-3 text-xs">
                      {range.sublabel}
                    </span>
                  ) : null}
                </button>
              ))}
            </>
          ) : null}
        </div>

        {multi ? (
          <div className="flex items-center justify-between border-border-1 border-t p-2">
            <span className="text-text-3 text-xs">
              {t("attendees.items.dateSelectedCount", {
                count: selected.length,
              })}
            </span>
            <div className="flex items-center gap-1">
              <Button type="button" variant="ghost" size="xs" onClick={onClear}>
                {t("attendees.items.dateClear")}
              </Button>
              <Button type="button" size="xs" onClick={() => setOpen(false)}>
                {t("attendees.items.dateApply")}
              </Button>
            </div>
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  );
};
