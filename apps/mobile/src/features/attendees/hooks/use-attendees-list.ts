import { useMemo, useState } from "react";
import { useLocalQuery } from "@/db/use-local-query";
import type { AppError } from "@/lib/app-error";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { traceCountedOperation } from "@/observability/tracing";
import type { AttendeeListRowModel } from "../attendee.types";
import type { StatusFilterValue } from "../lib/attendee-presentation";
import { listAttendees } from "../repositories/attendee-repository";

export type AttendeesListState = {
  rows: readonly AttendeeListRowModel[] | undefined;
  error: AppError | null;
  search: string;
  setSearch: (value: string) => void;
  statusFilter: StatusFilterValue;
  setStatusFilter: (value: StatusFilterValue) => void;
  guestlistFilter: string | null;
  setGuestlistFilter: (value: string | null) => void;
};

/**
 * SQLite-backed attendee list state. The search input updates immediately;
 * only the database query is debounced.
 */
export const useAttendeesList = (
  workspaceId: string | null,
  eventId: string | null,
): AttendeesListState => {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>("all");
  const [guestlistFilter, setGuestlistFilter] = useState<string | null>(null);
  const debouncedSearch = useDebouncedValue(search, 150);

  const filter = useMemo(() => {
    if (!workspaceId || !eventId) return null;
    return {
      workspaceId,
      eventId,
      ...(debouncedSearch.trim().length > 0 ? { search: debouncedSearch } : {}),
      ...(statusFilter !== "all" && statusFilter !== "checked-in"
        ? { status: statusFilter }
        : {}),
      ...(statusFilter === "checked-in" ? { checkedIn: true } : {}),
      ...(guestlistFilter ? { guestlistId: guestlistFilter } : {}),
    };
  }, [workspaceId, eventId, debouncedSearch, statusFilter, guestlistFilter]);

  const query = useLocalQuery(
    (db) =>
      filter
        ? traceCountedOperation(
            "mobile.attendee_list.load",
            "db.list_load",
            () => listAttendees(db, filter),
            { phase: "render" },
          )
        : [],
    [filter],
    eventId ? [`attendees:${eventId}`] : [],
  );

  return {
    rows: query.data,
    error: query.error,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    guestlistFilter,
    setGuestlistFilter,
  };
};
