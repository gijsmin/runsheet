import type {
  AttendeeListRow,
  AttendeesListFilter,
} from "@/modules/attendees/api/use-attendees-list";
import type { AttendeeListSearch } from "@/modules/attendees/lib/attendee-list-search";

export const buildAttendeesListFilter = ({
  scopedGuestlistId,
  search,
}: {
  scopedGuestlistId: string | undefined;
  search: AttendeeListSearch;
}): AttendeesListFilter => {
  const trimmed = search.search.trim();
  return {
    ...(scopedGuestlistId ? { guestlistId: scopedGuestlistId } : {}),
    ...(search.status === "all" ? {} : { status: search.status }),
    ...(trimmed.length === 0 ? {} : { search: trimmed }),
  };
};

export const createAttendeesResultSetKey = ({
  eventId,
  filter,
}: {
  eventId: string;
  filter: AttendeesListFilter;
}): string => JSON.stringify({ eventId, filter });

export const filterDisplayIdRows = ({
  attendee,
  scopedGuestlistId,
  search,
}: {
  attendee: AttendeeListRow | null | undefined;
  scopedGuestlistId: string | undefined;
  search: AttendeeListSearch;
}): AttendeeListRow[] => {
  if (!attendee) return [];
  if (search.status !== "all" && attendee.status !== search.status) {
    return [];
  }
  if (
    scopedGuestlistId !== undefined &&
    attendee.guestlist.id !== scopedGuestlistId
  ) {
    return [];
  }
  return [attendee];
};
