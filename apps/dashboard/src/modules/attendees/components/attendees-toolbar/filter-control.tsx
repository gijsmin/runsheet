import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@runsheet/ui/components/ui/sheet";
import { CheckIcon, ChevronDownIcon, ListFilterIcon } from "lucide-react";
import { type ReactNode, useState } from "react";
import type { FilterControlProps } from "@/modules/attendees/components/attendees-toolbar/types";
import { ALL_GUESTLISTS_SLUG } from "@/modules/attendees/lib/attendee-routes";
import {
  ATTENDEE_STATUS_FILTER_VALUES,
  isAttendeeStatusFilter,
} from "@/modules/attendees/lib/attendee-status-filter";

/** Renders desktop and mobile attendee filter controls. */
export const FilterControl = (props: FilterControlProps) => (
  <>
    <FilterSheet {...props} />
    <FilterDropdownMenu {...props} />
  </>
);

const FilterDropdownMenu = ({
  activeCount,
  guestlistSlug,
  guestlists,
  search,
  statusLabel,
  onSearchChange,
  onSelectGuestlist,
}: FilterControlProps) => {
  const t = useTranslation();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="hidden h-8 rounded-lg border-border-2 bg-surface px-2.5 text-xs text-text-2 shadow-xs sm:inline-flex"
          />
        }
      >
        <ListFilterIcon data-icon="inline-start" aria-hidden="true" />
        {t("attendees.filters.filterButton")}
        {activeCount > 0 ? (
          <span className="grid h-4 min-w-4 place-items-center rounded-full bg-brand-soft px-1 font-semibold text-xxs text-brand-soft-fg tabular-nums">
            {activeCount}
          </span>
        ) : null}
        <ChevronDownIcon data-icon="inline-end" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64 p-1.5">
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            {t("attendees.filters.statusLabel")}
          </DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={search.status}
            onValueChange={(value) => {
              if (isAttendeeStatusFilter(value)) {
                onSearchChange({ ...search, status: value });
              }
            }}
          >
            {ATTENDEE_STATUS_FILTER_VALUES.map((option) => (
              <DropdownMenuRadioItem
                key={option}
                value={option}
                className="rounded-lg text-xs"
              >
                {statusLabel(option)}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            {t("attendees.filters.guestlistLabel")}
          </DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={guestlistSlug}
            onValueChange={(slug) => onSelectGuestlist(slug)}
          >
            <DropdownMenuRadioItem
              value={ALL_GUESTLISTS_SLUG}
              className="rounded-lg text-xs"
            >
              {t("attendees.filters.allGuestlists")}
            </DropdownMenuRadioItem>
            {guestlists.map((guestlist) => (
              <DropdownMenuRadioItem
                key={guestlist.id}
                value={guestlist.slug}
                className="rounded-lg text-xs"
              >
                <span className="truncate">{guestlist.name}</span>
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

const FilterSheet = ({
  activeCount,
  guestlistSlug,
  guestlists,
  search,
  statusLabel,
  onSearchChange,
  onSelectGuestlist,
}: FilterControlProps) => {
  const t = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 rounded-lg border-border-2 bg-surface px-2.5 text-xs text-text-2 shadow-xs sm:hidden"
          />
        }
      >
        <ListFilterIcon data-icon="inline-start" aria-hidden="true" />
        {t("attendees.filters.filterButton")}
        {activeCount > 0 ? (
          <span className="grid h-4 min-w-4 place-items-center rounded-full bg-brand-soft px-1 font-semibold text-xxs text-brand-soft-fg tabular-nums">
            {activeCount}
          </span>
        ) : null}
      </SheetTrigger>
      {/* Bound the mobile filter sheet to the small viewport height so it stays draggable. */}
      <SheetContent side="bottom" className="max-h-[85svh] rounded-t-2xl p-0">
        <SheetHeader className="border-border-1 border-b px-4 py-3">
          <SheetTitle className="font-semibold text-sm">
            {t("attendees.filters.mobile")}
          </SheetTitle>
        </SheetHeader>
        <div className="grid gap-5 overflow-y-auto p-4">
          <MobileFilterGroup label={t("attendees.filters.statusLabel")}>
            <div
              role="radiogroup"
              aria-label={t("attendees.filters.statusLabel")}
              className="grid gap-1"
            >
              {ATTENDEE_STATUS_FILTER_VALUES.map((option) => (
                <MobileFilterOption
                  key={option}
                  selected={search.status === option}
                  onSelect={() => onSearchChange({ ...search, status: option })}
                >
                  {statusLabel(option)}
                </MobileFilterOption>
              ))}
            </div>
          </MobileFilterGroup>
          <MobileFilterGroup label={t("attendees.filters.guestlistLabel")}>
            <div
              role="radiogroup"
              aria-label={t("attendees.filters.guestlistLabel")}
              className="grid gap-1"
            >
              <MobileFilterOption
                selected={guestlistSlug === ALL_GUESTLISTS_SLUG}
                onSelect={() => onSelectGuestlist(ALL_GUESTLISTS_SLUG)}
              >
                {t("attendees.filters.allGuestlists")}
              </MobileFilterOption>
              {guestlists.map((guestlist) => (
                <MobileFilterOption
                  key={guestlist.id}
                  selected={guestlistSlug === guestlist.slug}
                  onSelect={() => onSelectGuestlist(guestlist.slug)}
                >
                  {guestlist.name}
                </MobileFilterOption>
              ))}
            </div>
          </MobileFilterGroup>
        </div>
      </SheetContent>
    </Sheet>
  );
};

const MobileFilterGroup = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <section className="grid gap-2">
    <h3 className="font-medium text-sm text-text-2">{label}</h3>
    {children}
  </section>
);

const MobileFilterOption = ({
  selected,
  onSelect,
  children,
}: {
  selected: boolean;
  onSelect: () => void;
  children: ReactNode;
}) => (
  <button
    type="button"
    role="radio"
    aria-checked={selected}
    className="flex min-h-10 w-full items-center justify-between gap-3 rounded-lg px-2.5 text-left text-sm outline-none transition-colors hover:bg-hover focus-visible:ring-2 focus-visible:ring-brand-soft"
    onClick={onSelect}
  >
    <span className="min-w-0 truncate">{children}</span>
    {selected ? (
      <CheckIcon
        className="size-4 shrink-0 text-brand-soft-fg"
        aria-hidden="true"
      />
    ) : (
      <span className="size-4 shrink-0" aria-hidden="true" />
    )}
  </button>
);
