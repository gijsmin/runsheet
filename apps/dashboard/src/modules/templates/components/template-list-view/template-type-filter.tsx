import { useTranslation } from "@runsheet/i18n";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@runsheet/ui/components/ui/popover";
import { cn } from "@runsheet/ui/lib/utils";
import { CheckIcon, ChevronDownIcon, ListFilterIcon } from "lucide-react";
import { useState } from "react";
import { TEMPLATE_TYPE_UI } from "../../lib/template-type-ui";
import type { TemplateTypeFilter as TemplateTypeFilterValue } from "../types";
import { TEMPLATE_TYPES } from "../types";

const TypeFilterRow = ({
  label,
  count,
  selected,
  dotClassName,
  onSelect,
}: {
  label: string;
  count: number;
  selected: boolean;
  dotClassName?: string;
  onSelect: () => void;
}) => (
  <button
    type="button"
    aria-pressed={selected}
    onClick={onSelect}
    className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-hover"
  >
    <span
      className={cn(
        "size-1.5 shrink-0 rounded-full",
        dotClassName ?? "bg-transparent",
      )}
      aria-hidden="true"
    />
    <span className="flex-1 text-left text-text-1">{label}</span>
    <span className="text-text-3 text-xs tabular-nums">{count}</span>
    <CheckIcon
      className={cn(
        "size-3.5 shrink-0",
        selected ? "text-text-1" : "invisible",
      )}
      aria-hidden="true"
    />
  </button>
);

/**
 * Type facet popover: "All types" plus one row per template type (category dot,
 * full-list count, check on the selected one). Single-select; closes on choice.
 */
export const TemplateTypeFilter = ({
  value,
  counts,
  onChange,
}: {
  value: TemplateTypeFilterValue;
  counts: Record<TemplateTypeFilterValue, number>;
  onChange: (value: TemplateTypeFilterValue) => void;
}) => {
  const t = useTranslation();
  const [open, setOpen] = useState(false);

  const triggerLabel =
    value === "all"
      ? t("templates.filters.allTypes")
      : t(TEMPLATE_TYPE_UI[value].labelKey);

  const select = (next: TemplateTypeFilterValue) => {
    onChange(next);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label={t("templates.filters.typeLabel")}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-sm text-text-2 hover:bg-hover"
          >
            <ListFilterIcon
              className="size-3.5 text-text-3"
              aria-hidden="true"
            />
            {triggerLabel}
            <ChevronDownIcon
              className="size-3.5 text-text-3"
              aria-hidden="true"
            />
          </button>
        }
      />
      <PopoverContent align="start" className="w-56 gap-0 p-1">
        <TypeFilterRow
          label={t("templates.filters.allTypes")}
          count={counts.all}
          selected={value === "all"}
          onSelect={() => select("all")}
        />
        {TEMPLATE_TYPES.map((type) => (
          <TypeFilterRow
            key={type}
            label={t(TEMPLATE_TYPE_UI[type].labelKey)}
            count={counts[type]}
            selected={value === type}
            dotClassName={TEMPLATE_TYPE_UI[type].dotClassName}
            onSelect={() => select(type)}
          />
        ))}
      </PopoverContent>
    </Popover>
  );
};
