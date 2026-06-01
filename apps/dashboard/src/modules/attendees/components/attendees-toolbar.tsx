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
import { Input } from "@runsheet/ui/components/ui/input";
import { Kbd } from "@runsheet/ui/components/ui/kbd";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@runsheet/ui/components/ui/sheet";
import {
  ArrowUpDownIcon,
  CheckIcon,
  ChevronDownIcon,
  Columns3Icon,
  GroupIcon,
  ListFilterIcon,
  PlusIcon,
  SearchIcon,
  XIcon,
} from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import {
  type AttendeeFilterChip,
  type AttendeeFilterLabels,
  getAttendeeFilterChips,
} from "@/modules/attendees/lib/attendee-filter-chips";
import type {
  AttendeeListSearch,
  AttendeeStatusFilter,
} from "@/modules/attendees/lib/attendee-list-search";
import { DEFAULT_ATTENDEE_LIST_SEARCH } from "@/modules/attendees/lib/attendee-list-search";
import { ALL_GUESTLISTS_SLUG } from "@/modules/attendees/lib/parse-attendee-route";
import { ATTENDEE_STATUS_GROUP_ORDER } from "@/modules/attendees/lib/status-groups";

const STATUS_FILTER_VALUES: readonly AttendeeStatusFilter[] = [
  "all",
  ...ATTENDEE_STATUS_GROUP_ORDER,
];

type GuestlistOption = { id: string; name: string; slug: string };

type AttendeesToolbarProps = {
  search: AttendeeListSearch;
  /** Guestlist scope slug from the path: `all` or a guestlist slug. */
  guestlistSlug: string;
  guestlists: readonly GuestlistOption[];
  visibleCount: number;
  totalCount: number | null;
  canCreate: boolean;
  onSearchChange: (search: AttendeeListSearch) => void;
  /** Navigate to a guestlist scope (`all` or a guestlist slug). */
  onSelectGuestlist: (slug: string) => void;
  onCreate: () => void;
};

/**
 * Attendee list toolbar. Text search stays left-aligned; route-backed filters
 * live behind one compact menu and render chips beneath the controls. Sort,
 * group, and display menus mirror the designed operational toolbar without
 * expanding backend scope beyond the current status/guestlist/search filters.
 */
export const AttendeesToolbar = ({
  search,
  guestlistSlug,
  guestlists,
  visibleCount,
  totalCount,
  canCreate,
  onSearchChange,
  onSelectGuestlist,
  onCreate,
}: AttendeesToolbarProps) => {
  const t = useTranslation();
  const [searchValue, setSearchValue] = useState(search.search);

  useEffect(() => {
    setSearchValue(search.search);
  }, [search.search]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      if (searchValue !== search.search) {
        onSearchChange({ ...search, search: searchValue });
      }
    }, 180);
    return () => window.clearTimeout(timeout);
  }, [onSearchChange, search, searchValue]);

  const statusLabel = (value: AttendeeStatusFilter): string => {
    switch (value) {
      case "all":
        return t("attendees.filters.allStatuses");
      case "PENDING":
        return t("attendees.status.pending");
      case "APPROVED":
        return t("attendees.status.approved");
      case "DECLINED":
        return t("attendees.status.declined");
    }
  };

  const chipLabels: AttendeeFilterLabels = {
    search: t("attendees.filters.searchLabel"),
    status: t("attendees.filters.statusShortLabel"),
    statuses: {
      PENDING: t("attendees.status.pending"),
      APPROVED: t("attendees.status.approved"),
      DECLINED: t("attendees.status.declined"),
    },
  };
  const chips = getAttendeeFilterChips(search, chipLabels);
  const activeFilterCount = chips.length;
  const total = totalCount ?? visibleCount;

  return (
    <div className="flex flex-col border-border-1 border-b">
      <div className="flex flex-wrap items-center gap-2 px-3 py-2 sm:px-4">
        <SearchField
          value={searchValue}
          placeholder={t("attendees.list.searchPlaceholder")}
          onChange={setSearchValue}
        />
        <FilterControl
          activeCount={activeFilterCount}
          guestlistSlug={guestlistSlug}
          guestlists={guestlists}
          search={search}
          statusLabel={statusLabel}
          onSearchChange={onSearchChange}
          onSelectGuestlist={onSelectGuestlist}
        />
        <ToolbarMenu
          icon={<ArrowUpDownIcon aria-hidden="true" />}
          label={t("attendees.filters.sortLabel")}
          value={t("attendees.filters.sortRecentlyAdded")}
        >
          <DropdownMenuRadioGroup value="recent">
            <DropdownMenuRadioItem value="recent" className="text-xs">
              {t("attendees.filters.sortRecentlyAdded")}
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </ToolbarMenu>
        <ToolbarMenu
          icon={<GroupIcon aria-hidden="true" />}
          label={t("attendees.filters.groupLabel")}
          value={t("attendees.filters.groupStatus")}
        >
          <DropdownMenuRadioGroup value="status">
            <DropdownMenuRadioItem value="status" className="text-xs">
              {t("attendees.filters.groupStatus")}
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </ToolbarMenu>
        <ToolbarMenu
          icon={<Columns3Icon aria-hidden="true" />}
          label={t("attendees.filters.displayLabel")}
          value={t("attendees.filters.displayComfortable")}
        >
          <DropdownMenuRadioGroup value="comfortable">
            <DropdownMenuRadioItem value="comfortable" className="text-xs">
              {t("attendees.filters.displayComfortable")}
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </ToolbarMenu>
        {canCreate ? (
          <Button
            type="button"
            size="sm"
            className="ml-auto h-8 gap-1.5"
            onClick={onCreate}
          >
            <PlusIcon data-icon="inline-start" aria-hidden="true" />
            {t("attendees.actions.newAttendee")}
          </Button>
        ) : null}
      </div>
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
                className={`size-[7px] shrink-0 rounded-full ${chipDotClass(chip, search.status)}`}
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
    </div>
  );
};

const FilterControl = (props: FilterControlProps) => (
  <>
    <FilterSheet {...props} />
    <FilterDropdownMenu {...props} />
  </>
);

type FilterControlProps = {
  activeCount: number;
  guestlistSlug: string;
  guestlists: readonly GuestlistOption[];
  search: AttendeeListSearch;
  statusLabel: (value: AttendeeStatusFilter) => string;
  onSearchChange: (search: AttendeeListSearch) => void;
  onSelectGuestlist: (slug: string) => void;
};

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
          <span className="grid h-4 min-w-4 place-items-center rounded-full bg-brand-soft px-1 font-semibold text-[11px] text-brand-soft-fg tabular-nums">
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
            {STATUS_FILTER_VALUES.map((option) => (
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
          <span className="grid h-4 min-w-4 place-items-center rounded-full bg-brand-soft px-1 font-semibold text-[11px] text-brand-soft-fg tabular-nums">
            {activeCount}
          </span>
        ) : null}
      </SheetTrigger>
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
              {STATUS_FILTER_VALUES.map((option) => (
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

const ToolbarMenu = ({
  icon,
  label,
  value,
  children,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  children: ReactNode;
}) => (
  <DropdownMenu>
    <DropdownMenuTrigger
      render={
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 rounded-lg px-2 text-xs text-text-2"
        />
      }
    >
      <span className="flex size-4 shrink-0 items-center justify-center text-text-3 [&_svg]:size-3.5">
        {icon}
      </span>
      <span className="hidden text-text-3 sm:inline">{label}</span>
      <span className="max-w-28 truncate font-medium text-foreground">
        {value}
      </span>
      <ChevronDownIcon data-icon="inline-end" aria-hidden="true" />
    </DropdownMenuTrigger>
    <DropdownMenuContent align="start" className="w-48 p-1.5">
      <DropdownMenuLabel>{label}</DropdownMenuLabel>
      {children}
    </DropdownMenuContent>
  </DropdownMenu>
);

const isAttendeeStatusFilter = (value: string): value is AttendeeStatusFilter =>
  STATUS_FILTER_VALUES.includes(value as AttendeeStatusFilter);

/** Leading category dot for a filter chip: status chips carry the solid status
 *  color (design `.dot.pending|approved|declined`); other chips use a neutral
 *  dot. */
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

const SearchField = ({
  value,
  placeholder,
  onChange,
}: {
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
}) => (
  <div className="relative min-w-[12rem] flex-1 basis-full sm:basis-auto">
    <SearchIcon
      className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-2.5 size-3.5 text-text-3"
      aria-hidden="true"
    />
    <Input
      type="search"
      value={value}
      placeholder={placeholder}
      aria-label={placeholder}
      className="h-8 bg-surface-2 pr-9 pl-8 text-xs"
      onChange={(event) => onChange(event.currentTarget.value)}
    />
    <Kbd className="-translate-y-1/2 pointer-events-none absolute top-1/2 right-2 hidden sm:flex">
      /
    </Kbd>
  </div>
);
