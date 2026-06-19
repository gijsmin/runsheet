import { useTranslation } from "@runsheet/i18n";
import { ChevronRightIcon } from "lucide-react";
import type { Ref } from "react";
import type { CheckInRosterFacets } from "../api/use-check-in-roster";
import type { CheckInActivityEntry } from "../api/use-check-in-session-activity";
import type { CheckInSearch } from "../lib/check-in-search";
import type { CheckInRowView } from "../lib/types";
import { CheckInAttendeeList } from "./check-in-attendee-list";
import {
  type CheckInDateOption,
  CheckInDateSelector,
} from "./check-in-date-selector";
import { CheckInFilters } from "./check-in-filters";
import { CheckInProgress } from "./check-in-progress";
import { CheckInRecentActivity } from "./check-in-recent-activity";

type Props = {
  single: boolean;
  /** Event name shown in the local breadcrumb above the queue. */
  eventName: string;
  dates: CheckInDateOption[];
  activeDateId: string | null;
  activeDateLabel: string;
  timezone: string;
  search: CheckInSearch;
  onPatch: (patch: Partial<CheckInSearch>) => void;
  facets: CheckInRosterFacets;
  guestlists: { id: string; name: string }[];
  rows: CheckInRowView[];
  /** Fully-filtered match count (server) — the queue headline; not loaded rows. */
  totalCount: number;
  selectedId: string | null;
  hasNextPage: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
  fetching: boolean;
  activity: CheckInActivityEntry[];
  recentOpen: boolean;
  onToggleRecent: () => void;
  searchRef: Ref<HTMLInputElement>;
};

/** Left-pane queue: date selector, filters, progress, the list, recent activity. */
export const CheckInQueue = ({
  single,
  eventName,
  dates,
  activeDateId,
  activeDateLabel,
  timezone,
  search,
  onPatch,
  facets,
  guestlists,
  rows,
  totalCount,
  selectedId,
  hasNextPage,
  loadingMore,
  onLoadMore,
  fetching,
  activity,
  recentOpen,
  onToggleRecent,
  searchRef,
}: Props) => {
  const t = useTranslation();
  return (
    <div className="flex h-full flex-col bg-surface-2">
      <div className="flex shrink-0 items-center gap-1.5 border-border-1 border-b px-3 py-2.5 text-[13px]">
        <span className="truncate text-text-3">{eventName}</span>
        <ChevronRightIcon className="size-3.5 shrink-0 text-text-4" />
        <span className="truncate font-semibold text-foreground">
          {t("events.checkIn.title")}
        </span>
      </div>

      <div className="flex flex-col gap-3 border-border-1 border-b p-3">
        {!single && activeDateId && (
          <CheckInDateSelector
            dates={dates}
            activeDateId={activeDateId}
            timezone={timezone}
            onSelect={(date) => onPatch({ date })}
          />
        )}
        <CheckInProgress
          checkedIn={facets.checkedIn}
          total={facets.total}
          issues={facets.issues}
        />
        <CheckInFilters
          q={search.q}
          onSearchChange={(q) => onPatch({ q })}
          segment={search.segment}
          onSegmentChange={(segment) => onPatch({ segment })}
          counts={{
            all: facets.total,
            notIn: facets.notCheckedIn,
            checkedIn: facets.checkedIn,
            issues: facets.issues,
          }}
          single={single}
          showing={search.showing}
          onShowingChange={(showing) => onPatch({ showing })}
          showingCounts={{
            everyone: facets.total,
            attending: facets.attending,
            notAttending: facets.notAttending,
          }}
          activeDateLabel={activeDateLabel}
          totalCount={totalCount}
          guestlists={guestlists}
          guestlistId={search.guestlist}
          onGuestlistChange={(guestlist) => onPatch({ guestlist })}
          searchRef={searchRef}
        />
      </div>

      <CheckInAttendeeList
        rows={rows}
        selectedId={selectedId}
        single={single}
        timezone={timezone}
        activeDateLabel={activeDateLabel}
        onSelect={(id) => onPatch({ selected: id })}
        hasNextPage={hasNextPage}
        loadingMore={loadingMore}
        onLoadMore={onLoadMore}
        fetching={fetching}
      />

      <CheckInRecentActivity
        entries={activity}
        open={recentOpen}
        onToggle={onToggleRecent}
        timezone={timezone}
      />
    </div>
  );
};
