import { useTranslation } from "@runsheet/i18n";
import {
  PartnersFilterGroup,
  PartnersMobileFilterSheet,
  PartnersSearchField,
  PartnersStatusSegmented,
  PartnersTypeSelect,
} from "@/modules/partners/components/partners-toolbar/filter-controls";
import type {
  PartnerStatusTab,
  PartnersListSearch,
  PartnerTypeFilter,
} from "@/modules/partners/lib/parse-partner-route";

export const PartnersMobileToolbar = ({
  activeFilterCount,
  hasActiveFilters,
  search,
  searchValue,
  statusLabel,
  onClearFilters,
  onSearchChange,
  onSearchValueChange,
}: {
  activeFilterCount: number;
  hasActiveFilters: boolean;
  search: PartnersListSearch;
  searchValue: string;
  statusLabel: (value: PartnerStatusTab) => string;
  onClearFilters: () => void;
  onSearchChange: (search: PartnersListSearch) => void;
  onSearchValueChange: (value: string) => void;
}) => {
  const t = useTranslation();
  return (
    <div className="flex items-stretch gap-2 border-border-1 border-b bg-surface-2 p-2.5 md:hidden">
      <PartnersSearchField
        value={searchValue}
        placeholder={t("partners.list.searchPlaceholder")}
        onChange={onSearchValueChange}
      />
      <PartnersMobileFilterSheet
        activeFilterCount={activeFilterCount}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={onClearFilters}
      >
        <PartnersFilterGroup label={t("partners.filters.statusLabel")}>
          <PartnersStatusSegmented
            fullWidth
            value={search.status}
            getLabel={statusLabel}
            onChange={(status) => onSearchChange({ ...search, status })}
          />
        </PartnersFilterGroup>
        <PartnersFilterGroup label={t("partners.filters.typeLabel")}>
          <PartnersTypeSelect
            fullWidth
            value={search.type}
            onChange={(type) => onSearchChange({ ...search, type })}
          />
        </PartnersFilterGroup>
      </PartnersMobileFilterSheet>
    </div>
  );
};

export const PartnersDesktopToolbar = ({
  search,
  searchValue,
  statusLabel,
  onSearchChange,
  onSearchValueChange,
}: {
  search: PartnersListSearch;
  searchValue: string;
  statusLabel: (value: PartnerStatusTab) => string;
  onSearchChange: (search: PartnersListSearch) => void;
  onSearchValueChange: (value: string) => void;
}) => {
  const t = useTranslation();
  return (
    <div className="hidden items-center gap-2 border-border-1 border-b bg-surface-2 p-2.5 md:flex">
      <PartnersSearchField
        value={searchValue}
        placeholder={t("partners.list.searchPlaceholder")}
        onChange={onSearchValueChange}
      />
      <PartnersStatusSegmented
        value={search.status}
        getLabel={statusLabel}
        onChange={(status) => onSearchChange({ ...search, status })}
      />
      <PartnersTypeSelect
        value={search.type}
        onChange={(type: PartnerTypeFilter) =>
          onSearchChange({ ...search, type })
        }
      />
    </div>
  );
};
