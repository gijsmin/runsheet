import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { CalendarIcon, SearchIcon } from "lucide-react";
import type * as React from "react";
import { ButtonLink } from "@/components/routing/button-link";
import type { EventListSearch } from "@/modules/events/lib/event-list-search";

type EventsEmptyStateOptions = {
  workspaceSlug: string;
  search: EventListSearch;
  onSearchChange: (search: EventListSearch) => void;
};

type EventsEmptyStateContent = {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
};

/** Builds Events-specific empty and filtered-empty state copy/actions. */
export const useEventsEmptyState = ({
  workspaceSlug,
  search,
  onSearchChange,
}: EventsEmptyStateOptions): Pick<
  {
    empty: EventsEmptyStateContent;
    filtered: EventsEmptyStateContent;
  },
  "empty" | "filtered"
> => {
  const t = useTranslation();

  return {
    empty: {
      title: t("events.index.empty.title"),
      description: t("events.index.empty.description"),
      actions: (
        <ButtonLink
          to="/$workspaceSlug/events/new"
          params={{ workspaceSlug }}
          size="sm"
        >
          {t("events.index.actions.create")}
        </ButtonLink>
      ),
    },
    filtered: {
      title: t("events.index.noResults.title"),
      description: t("events.index.noResults.description"),
      actions: (
        <div className="flex justify-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onSearchChange({ ...search, search: undefined })}
          >
            {t("events.index.actions.clearSearch")}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              onSearchChange({
                view: "all",
                ...(search.search ? { search: search.search } : {}),
                sort: "date",
                dir: "desc",
              })
            }
          >
            {t("events.index.actions.resetFilters")}
          </Button>
        </div>
      ),
    },
  };
};

/** Picks the Events empty-state icon for the current filter state. */
export const getEventsEmptyStateIcon = (isFiltered: boolean) =>
  isFiltered ? SearchIcon : CalendarIcon;
