import { useTranslation } from "@runsheet/i18n";
import { useEffect, useState } from "react";
import {
  PartnersDesktopToolbar,
  PartnersMobileToolbar,
} from "@/modules/partners/components/partners-toolbar/toolbar-layouts";
import type {
  PartnerStatusTab,
  PartnersListSearch,
} from "@/modules/partners/lib/parse-partner-route";
import type { PartnerStatusCounts } from "@/modules/partners/lib/partner-list-filtering";

type Translate = ReturnType<typeof useTranslation>;

type PartnersToolbarProps = {
  search: PartnersListSearch;
  counts: PartnerStatusCounts;
  onSearchChange: (search: PartnersListSearch) => void;
};

/**
 * Partners list toolbar (design `partners-list.png`). Text search is always
 * visible; the Active/Archived/All status tabs carry client-derived counts; the
 * Type filter sits inline on `md+` and collapses into a bottom `Sheet` on
 * mobile — mirroring the attendees toolbar so the layout never overlaps the
 * topbar/drawer at 320/414/768. Search is debounced locally.
 */
export const PartnersToolbar = ({
  search,
  counts,
  onSearchChange,
}: PartnersToolbarProps) => {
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

  const statusLabel = (value: PartnerStatusTab): string =>
    t("partners.filters.tabWithCount", {
      label: statusBaseLabel(value, t),
      count: counts[value],
    });

  const activeFilterCount =
    (search.status === "active" ? 0 : 1) + (search.type === "all" ? 0 : 1);
  const hasActiveFilters = activeFilterCount > 0;
  const clearFilters = () =>
    onSearchChange({ ...search, status: "active", type: "all" });

  return (
    <div className="flex flex-col">
      <PartnersMobileToolbar
        activeFilterCount={activeFilterCount}
        hasActiveFilters={hasActiveFilters}
        search={search}
        searchValue={searchValue}
        statusLabel={statusLabel}
        onClearFilters={clearFilters}
        onSearchChange={onSearchChange}
        onSearchValueChange={setSearchValue}
      />
      <PartnersDesktopToolbar
        search={search}
        searchValue={searchValue}
        statusLabel={statusLabel}
        onSearchChange={onSearchChange}
        onSearchValueChange={setSearchValue}
      />
    </div>
  );
};

const statusBaseLabel = (value: PartnerStatusTab, t: Translate): string => {
  switch (value) {
    case "active":
      return t("partners.filters.active");
    case "archived":
      return t("partners.filters.archived");
    case "all":
      return t("partners.filters.all");
  }
};
