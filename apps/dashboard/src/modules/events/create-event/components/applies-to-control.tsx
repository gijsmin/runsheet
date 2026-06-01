import { useTranslation } from "@runsheet/i18n";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@runsheet/ui/components/ui/popover";
import { cn } from "@runsheet/ui/lib/utils";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import type { CreateEventDateRow, CreateEventItemRow } from "../types";

type AppliesToControlProps = {
  dateRowIds: string[];
  dates: CreateEventDateRow[];
  onChange: (patch: Partial<CreateEventItemRow>) => void;
};

const SHORT_DATE = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

const dateLabel = (date: CreateEventDateRow) =>
  date.name || (date.startsAt ? SHORT_DATE.format(date.startsAt) : "—");

/** Applies-to multi-select popover — empty selection means "applies to all dates". */
export const AppliesToControl = ({
  dateRowIds,
  dates,
  onChange,
}: AppliesToControlProps) => {
  const t = useTranslation();
  const hasSelection = dateRowIds.length > 0;
  const label = hasSelection
    ? dates
        .filter((date) => dateRowIds.includes(date.id))
        .map(dateLabel)
        .join(", ")
    : t("events.create.items.appliesTo.notDateSpecific");

  const toggle = (id: string) => {
    const nextIds = dateRowIds.includes(id)
      ? dateRowIds.filter((existing) => existing !== id)
      : [...dateRowIds, id];
    onChange({
      dateRowIds: nextIds,
      appliesToMode:
        nextIds.length > 0 ? "SPECIFIC_DATES" : "NOT_DATE_SPECIFIC",
    });
  };

  return (
    <Popover>
      <PopoverTrigger
        className={cn(
          "inline-flex h-7 max-w-full items-center gap-2 rounded-md border border-transparent px-2 text-xs transition-colors",
          "hover:bg-hover hover:text-foreground",
          "data-[state=open]:border-primary data-[state=open]:bg-surface data-[state=open]:ring-2 data-[state=open]:ring-accent",
          hasSelection ? "text-brand-soft-fg" : "text-text-3",
        )}
      >
        <span className="truncate">{label}</span>
        <ChevronDownIcon
          aria-hidden="true"
          className="size-3 shrink-0 text-text-3"
        />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 p-2">
        {dates.length === 0 ? (
          <p className="px-2 py-2 text-xs text-text-3">
            {t("events.create.items.appliesTo.addDateFirst")}
          </p>
        ) : (
          <div className="flex max-h-56 flex-col gap-0.5 overflow-auto">
            {dates.map((date) => {
              const checked = dateRowIds.includes(date.id);
              return (
                <button
                  key={date.id}
                  type="button"
                  onClick={() => toggle(date.id)}
                  className="flex items-center justify-between rounded-md px-2 py-1.5 text-xs hover:bg-hover"
                >
                  <span className="truncate">{dateLabel(date)}</span>
                  {checked ? (
                    <CheckIcon
                      aria-hidden="true"
                      className="size-3 text-primary"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
};
