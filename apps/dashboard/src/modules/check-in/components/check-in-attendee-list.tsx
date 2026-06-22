import { useTranslation } from "@runsheet/i18n";
import { Loader2Icon, UsersIcon } from "lucide-react";
import { useCallback, useRef } from "react";
import type { CheckInRowView } from "../lib/types";
import { CheckInAttendeeRow } from "./check-in-attendee-row";

type Props = {
  rows: CheckInRowView[];
  /** Selected attendee's display id — highlights the matching row. */
  selectedId: string | null;
  single: boolean;
  timezone: string;
  activeDateLabel: string;
  onSelect: (displayId: string) => void;
  hasNextPage: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
  fetching: boolean;
  /** A search/filter is active — distinguishes "no matches" from "no attendees yet". */
  filtered: boolean;
};

/** Virtual-free infinite-scroll queue: an IntersectionObserver sentinel pages in. */
export const CheckInAttendeeList = ({
  rows,
  selectedId,
  single,
  timezone,
  activeDateLabel,
  onSelect,
  hasNextPage,
  loadingMore,
  onLoadMore,
  fetching,
  filtered,
}: Props) => {
  const t = useTranslation();
  const loadMoreRef = useRef(onLoadMore);
  loadMoreRef.current = onLoadMore;
  const observerRef = useRef<IntersectionObserver | null>(null);

  // Ref callback so the observer rebinds whenever the sentinel mounts/unmounts —
  // including when a filter change replaces the list (a static effect dep on
  // hasNextPage would keep observing a now-detached node and stop paging).
  const sentinelRef = useCallback((node: HTMLDivElement | null) => {
    observerRef.current?.disconnect();
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting))
          loadMoreRef.current();
      },
      { rootMargin: "200px" },
    );
    observer.observe(node);
    observerRef.current = observer;
  }, []);

  if (rows.length === 0 && !fetching) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-10 text-center">
        <UsersIcon className="size-6 text-text-3" />
        <p className="font-medium text-xs text-text-2">
          {filtered
            ? t("events.checkIn.queue.noMatches")
            : t("events.checkIn.queue.empty")}
        </p>
        <p className="text-xs text-text-3">
          {filtered
            ? t("events.checkIn.queue.noMatchesBody")
            : t("events.checkIn.queue.emptyBody")}
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      {rows.map((row) => (
        <CheckInAttendeeRow
          key={row.id}
          row={row}
          selected={row.displayId === selectedId}
          single={single}
          timezone={timezone}
          activeDateLabel={activeDateLabel}
          onSelect={onSelect}
        />
      ))}
      {hasNextPage && <div ref={sentinelRef} className="h-px" />}
      {loadingMore && (
        <div className="flex items-center justify-center py-3 text-text-3">
          <Loader2Icon className="size-4 animate-spin" />
        </div>
      )}
    </div>
  );
};
