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
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@runsheet/ui/components/ui/sheet";
import { cn } from "@runsheet/ui/lib/utils";
import { FilterIcon, SearchIcon } from "lucide-react";
import type {
  PartnerStatusTab,
  PartnerTypeFilter,
} from "@/modules/partners/lib/parse-partner-route";
import { partnerTypeLabelKey } from "@/modules/partners/lib/partner-badges";
import { PARTNER_TYPE_VALUES } from "@/modules/partners/lib/partner-types";

export const STATUS_TAB_VALUES: readonly PartnerStatusTab[] = [
  "active",
  "archived",
  "all",
];

export const PartnersSearchField = ({
  value,
  placeholder,
  onChange,
}: {
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
}) => (
  <div className="relative min-w-0 flex-1">
    <SearchIcon
      className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-2.5 size-3.5 text-text-3"
      aria-hidden="true"
    />
    <Input
      type="search"
      value={value}
      placeholder={placeholder}
      aria-label={placeholder}
      className="h-8 bg-surface pl-8 text-xs"
      onChange={(event) => onChange(event.currentTarget.value)}
    />
  </div>
);

export const PartnersFilterGroup = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) => (
  <div className="grid gap-1.5">
    <span className="font-medium text-text-3 text-xxs uppercase tracking-wide">
      {label}
    </span>
    {children}
  </div>
);

export const PartnersStatusSegmented = ({
  fullWidth = false,
  value,
  getLabel,
  onChange,
}: {
  fullWidth?: boolean | undefined;
  value: PartnerStatusTab;
  getLabel: (value: PartnerStatusTab) => string;
  onChange: (value: PartnerStatusTab) => void;
}) => {
  const t = useTranslation();
  return (
    <div
      className={cn(
        "inline-flex h-8 rounded-md border border-border bg-surface p-0.5",
        fullWidth && "w-full",
      )}
      role="group"
      aria-label={t("partners.filters.statusLabel")}
    >
      {STATUS_TAB_VALUES.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          className={cn(
            "rounded px-3 text-text-2 text-xs transition-colors hover:text-foreground",
            fullWidth && "flex-1",
            value === option &&
              "bg-brand-soft font-medium text-brand-soft-fg hover:text-brand-soft-fg",
          )}
          onClick={() => onChange(option)}
        >
          {getLabel(option)}
        </button>
      ))}
    </div>
  );
};

export const PartnersTypeSelect = ({
  fullWidth = false,
  value,
  onChange,
}: {
  fullWidth?: boolean | undefined;
  value: PartnerTypeFilter;
  onChange: (value: PartnerTypeFilter) => void;
}) => {
  const t = useTranslation();
  const selectedLabel =
    value === "all"
      ? t("partners.filters.allTypes")
      : t(partnerTypeLabelKey(value));

  return (
    <Select
      value={value}
      onValueChange={(next) => {
        if (next !== null) onChange(next as PartnerTypeFilter);
      }}
    >
      <SelectTrigger
        size="sm"
        aria-label={`${t("partners.filters.typeLabel")}: ${selectedLabel}`}
        className={cn("h-8 min-w-0 bg-surface text-xs", fullWidth && "w-full")}
      >
        <span className="shrink-0 font-medium text-text-2">
          {t("partners.filters.typeLabel")}
        </span>
        <SelectValue className="min-w-0 truncate text-text-3">
          {(selected) =>
            selected === "all"
              ? t("partners.filters.allTypes")
              : t(
                  partnerTypeLabelKey(
                    selected as Exclude<PartnerTypeFilter, "all">,
                  ),
                )
          }
        </SelectValue>
      </SelectTrigger>
      <SelectContent align="start">
        <SelectItem value="all">{t("partners.filters.allTypes")}</SelectItem>
        {PARTNER_TYPE_VALUES.map((type) => (
          <SelectItem key={type} value={type}>
            {t(partnerTypeLabelKey(type))}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

export const PartnersMobileFilterSheet = ({
  activeFilterCount,
  children,
  hasActiveFilters,
  onClearFilters,
}: {
  activeFilterCount: number;
  children: React.ReactNode;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
}) => {
  const t = useTranslation();
  return (
    <Sheet>
      <SheetTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 shrink-0"
          />
        }
      >
        <FilterIcon data-icon="inline-start" aria-hidden="true" />
        {t("partners.filters.title")}
        {activeFilterCount > 0 ? (
          <span className="ml-1 rounded-full bg-brand-soft px-1.5 text-brand-soft-fg text-xxs tabular-nums">
            {activeFilterCount}
          </span>
        ) : null}
      </SheetTrigger>
      <SheetContent side="bottom" className="rounded-t-2xl p-0">
        <SheetHeader className="flex-row items-center justify-between gap-2">
          <SheetTitle>{t("partners.filters.title")}</SheetTitle>
          {hasActiveFilters ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-text-2 text-xs"
              onClick={onClearFilters}
            >
              {t("partners.filters.clear")}
            </Button>
          ) : null}
        </SheetHeader>
        <div className="grid gap-4 p-4">{children}</div>
      </SheetContent>
    </Sheet>
  );
};
