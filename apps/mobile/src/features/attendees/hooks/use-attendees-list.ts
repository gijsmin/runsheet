import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocalQuery } from "@/db/use-local-query";
import type { AppError } from "@/lib/app-error";
import { kv } from "@/lib/kv";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { traceCountedOperation } from "@/observability/tracing";
import type { AttendeeListRowModel } from "../attendee.types";
import {
  type AttendeeFilterModel,
  DEFAULT_ATTENDEE_FILTER,
  parseAttendeeFilter,
  serializeAttendeeFilter,
} from "../lib/attendee-filter-model";
import { listAttendees } from "../repositories/attendee-repository";

export type AttendeesListState = {
  rows: readonly AttendeeListRowModel[] | undefined;
  error: AppError | null;
  search: string;
  setSearch: (value: string) => void;
  filter: AttendeeFilterModel;
  setFilter: (value: AttendeeFilterModel) => void;
};

const filterKey = (eventId: string) => `runsheet.attendeeFilters.${eventId}`;

/**
 * SQLite-backed attendee list state. The search input updates immediately; only
 * the database query is debounced. Every filter lives in the sheet and persists
 * per event via kv, so switching events restores its last filters and switching
 * back is stable.
 */
export const useAttendeesList = (
  workspaceId: string | null,
  eventId: string | null,
): AttendeesListState => {
  const [search, setSearch] = useState("");
  const [filter, setFilterState] = useState<AttendeeFilterModel>(
    DEFAULT_ATTENDEE_FILTER,
  );
  const debouncedSearch = useDebouncedValue(search, 150);

  useEffect(() => {
    setFilterState(
      eventId
        ? parseAttendeeFilter(kv.get(filterKey(eventId)))
        : DEFAULT_ATTENDEE_FILTER,
    );
  }, [eventId]);

  const setFilter = useCallback(
    (next: AttendeeFilterModel) => {
      setFilterState(next);
      if (eventId) kv.set(filterKey(eventId), serializeAttendeeFilter(next));
    },
    [eventId],
  );

  const listFilter = useMemo(() => {
    if (!workspaceId || !eventId) return null;
    return {
      workspaceId,
      eventId,
      ...(debouncedSearch.trim().length > 0 ? { search: debouncedSearch } : {}),
      ...(filter.status !== "all" ? { status: filter.status } : {}),
      ...(filter.checkIn !== "all"
        ? { checkedIn: filter.checkIn === "checked-in" }
        : {}),
      ...(filter.guestlistId ? { guestlistId: filter.guestlistId } : {}),
      ...(filter.delivery === "savedOnDevice"
        ? { savedOnDeviceOnly: true }
        : {}),
      ...(filter.delivery === "needsAttention"
        ? { needsAttentionOnly: true }
        : {}),
    };
  }, [workspaceId, eventId, debouncedSearch, filter]);

  const query = useLocalQuery(
    (db) =>
      listFilter
        ? traceCountedOperation(
            "mobile.attendee_list.load",
            "db.list_load",
            () => listAttendees(db, listFilter),
            { phase: "render" },
          )
        : [],
    [listFilter],
    eventId ? [`attendees:${eventId}`] : [],
  );

  return {
    rows: query.data,
    error: query.error,
    search,
    setSearch,
    filter,
    setFilter,
  };
};
