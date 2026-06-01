import type { TranslationKey } from "@runsheet/i18n";
import { useTranslation } from "@runsheet/i18n";
import { DataTable } from "@runsheet/ui/data-table";
import { cn } from "@runsheet/ui/lib/utils";
import { useEffect, useState } from "react";
import {
  type EventListSearch,
  type EventListView,
  scheduleDebouncedEventListSearchChange,
} from "@/modules/events/lib/event-list-search";

type EventsToolbarProps = {
  search: EventListSearch;
  onSearchChange: (search: EventListSearch) => void;
  tabCounts?: Partial<Record<EventListView, number>> | undefined;
};

/** Search and status/schedule filters for the Events index. */
export const EventsToolbar = ({
  search,
  onSearchChange,
  tabCounts,
}: EventsToolbarProps) => {
  const t = useTranslation();
  const [searchValue, setSearchValue] = useState(search.search ?? "");

  useEffect(() => {
    setSearchValue(search.search ?? "");
  }, [search.search]);

  useEffect(
    () =>
      scheduleDebouncedEventListSearchChange({
        search,
        value: searchValue,
        onSearchChange,
      }),
    [onSearchChange, search, searchValue],
  );

  return (
    <DataTable.Toolbar className="gap-2 border-y border-border-1 bg-surface px-5 py-2.5 md:items-center md:gap-2 md:border-0 md:bg-transparent md:p-0">
      <div className="w-full md:w-80">
        <DataTable.SearchInput
          value={searchValue}
          containerClassName="h-9 rounded-lg bg-surface md:h-9 md:rounded-md"
          className="text-sm"
          placeholder={t("events.index.searchPlaceholder")}
          aria-label={t("events.index.searchLabel")}
          onChange={(event) => setSearchValue(event.currentTarget.value)}
        />
      </div>

      <DataTable.Tabs
        role="tablist"
        aria-label={t("events.index.tabs.label")}
        className="flex min-w-0 items-center gap-2 overflow-x-auto bg-surface md:h-9 md:gap-1 md:rounded-lg md:border md:border-border md:p-0.5"
      >
        {EVENT_TABS.map((tab) => {
          const active = search.view === tab.view;
          return (
            <button
              key={tab.view}
              type="button"
              role="tab"
              aria-selected={active}
              data-active={active ? "true" : "false"}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-surface px-2.5 text-sm text-text-2 transition-colors hover:bg-muted hover:text-foreground md:h-full md:rounded-md md:border-0 md:bg-transparent md:px-3",
                active && "bg-brand-soft font-medium text-brand-soft-fg",
              )}
              onClick={() => onSearchChange({ ...search, view: tab.view })}
            >
              <span>{t(tab.labelKey)}</span>
              {tabCounts?.[tab.view] !== undefined ? (
                <span className="tabular-nums text-current/70">
                  {tabCounts[tab.view]}
                </span>
              ) : null}
            </button>
          );
        })}
      </DataTable.Tabs>
    </DataTable.Toolbar>
  );
};

const EVENT_TABS: Array<{ view: EventListView; labelKey: TranslationKey }> = [
  { view: "all", labelKey: "events.index.tabs.all" },
  { view: "draft", labelKey: "events.index.tabs.draft" },
  { view: "upcoming", labelKey: "events.index.tabs.upcoming" },
  { view: "active", labelKey: "events.index.tabs.active" },
  { view: "past", labelKey: "events.index.tabs.past" },
  { view: "archived", labelKey: "events.index.tabs.archived" },
];
