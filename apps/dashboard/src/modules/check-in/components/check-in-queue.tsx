import { useTranslation } from "@runsheet/i18n";
import { WorkspacePaneTopbar } from "@runsheet/ui/components/layout/workspace-topbar";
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
  rows: CheckInRowView[];
  /** Selected attendee's display id (highlights its row), or null. */
  selectedId: string | null;
  /** Select an attendee by display id (drives the `{-$attendeeId}` route param). */
  onSelectAttendee: (displayId: string) => void;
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
  rows,
  selectedId,
  onSelectAttendee,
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
      <WorkspacePaneTopbar
        showSidebarTrigger
        sidebarTriggerLabel={t("shell.topbar.openSidebar")}
        breadcrumbs={[
          { label: eventName },
          { label: t("events.checkIn.title") },
        ]}
      />

      <div className="flex shrink-0 flex-col gap-3 border-border-1 border-b p-3">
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
          searchRef={searchRef}
        />
      </div>

      <CheckInAttendeeList
        rows={rows}
        selectedId={selectedId}
        single={single}
        timezone={timezone}
        activeDateLabel={activeDateLabel}
        onSelect={onSelectAttendee}
        hasNextPage={hasNextPage}
        loadingMore={loadingMore}
        onLoadMore={onLoadMore}
        fetching={fetching}
        filtered={search.q.trim().length > 0}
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
