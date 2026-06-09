import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@runsheet/ui/components/ui/empty";
import { LayoutGridIcon, PlusIcon, SearchIcon } from "lucide-react";

/**
 * Items-tab empty states: no items assigned, no search match, or no filter
 * match. Mirrors `items-list-empty.png` / `filtered-list-empty.png`.
 */
export const AssignedItemsEmptyState = ({
  variant,
  query,
  canManage,
  onAssign,
  onClearSearch,
  onClearFilters,
}: {
  variant: "none" | "search" | "filter";
  query?: string | undefined;
  canManage?: boolean | undefined;
  onAssign?: (() => void) | undefined;
  onClearSearch?: (() => void) | undefined;
  onClearFilters?: (() => void) | undefined;
}) => {
  const t = useTranslation();

  if (variant === "search") {
    return (
      <Empty className="py-12">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <SearchIcon />
          </EmptyMedia>
          <EmptyTitle>
            {t("attendees.items.searchEmptyTitle", { query: query ?? "" })}
          </EmptyTitle>
          <EmptyDescription>
            {t("attendees.items.searchEmptyDescription")}
          </EmptyDescription>
        </EmptyHeader>
        {onClearSearch ? (
          <EmptyContent>
            <Button type="button" variant="link" onClick={onClearSearch}>
              {t("attendees.items.clearSearch")}
            </Button>
          </EmptyContent>
        ) : null}
      </Empty>
    );
  }

  if (variant === "filter") {
    return (
      <Empty className="py-12">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <SearchIcon />
          </EmptyMedia>
          <EmptyTitle>{t("attendees.items.filterEmptyTitle")}</EmptyTitle>
          <EmptyDescription>
            {t("attendees.items.filterEmptyDescription")}
          </EmptyDescription>
        </EmptyHeader>
        {onClearFilters ? (
          <EmptyContent>
            <Button type="button" variant="link" onClick={onClearFilters}>
              {t("attendees.items.clearFilters")}
            </Button>
          </EmptyContent>
        ) : null}
      </Empty>
    );
  }

  return (
    <Empty className="py-12">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <LayoutGridIcon />
        </EmptyMedia>
        <EmptyTitle>{t("attendees.items.listEmptyTitle")}</EmptyTitle>
        <EmptyDescription>
          {t("attendees.items.listEmptyDescription")}
        </EmptyDescription>
      </EmptyHeader>
      {canManage && onAssign ? (
        <EmptyContent>
          <Button type="button" onClick={onAssign}>
            <PlusIcon data-icon="inline-start" aria-hidden />
            {t("attendees.items.addItem")}
          </Button>
        </EmptyContent>
      ) : null}
    </Empty>
  );
};
