import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@runsheet/ui/components/ui/dropdown-menu";
import {
  ArrowUpDownIcon,
  Columns3Icon,
  GroupIcon,
  PlusIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { FilterChipsRow } from "@/modules/attendees/components/attendees-toolbar/filter-chips-row";
import { FilterControl } from "@/modules/attendees/components/attendees-toolbar/filter-control";
import { SearchField } from "@/modules/attendees/components/attendees-toolbar/search-field";
import { ToolbarMenu } from "@/modules/attendees/components/attendees-toolbar/toolbar-menu";
import type { AttendeesToolbarProps } from "@/modules/attendees/components/attendees-toolbar/types";
import {
  type AttendeeFilterLabels,
  getAttendeeFilterChips,
} from "@/modules/attendees/lib/attendee-filter-chips";
import type { AttendeeStatusFilter } from "@/modules/attendees/lib/attendee-list-search";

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

  return (
    <div className="flex flex-col border-border-1 border-b">
      <div className="flex flex-wrap items-center gap-2 px-3 py-2 sm:px-4">
        <SearchField
          value={searchValue}
          placeholder={t("attendees.list.searchPlaceholder")}
          onChange={setSearchValue}
        />
        <FilterControl
          activeCount={chips.length}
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
      <FilterChipsRow
        chips={chips}
        status={search.status}
        visibleCount={visibleCount}
        totalCount={totalCount}
        onSearchChange={onSearchChange}
      />
    </div>
  );
};
