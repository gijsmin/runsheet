import type { AttendeeGroupCount } from "@/modules/attendees/api/use-attendees-list";
import {
  getAttendeeStatusCircleStatus,
  getAttendeeStatusTone,
} from "@/modules/attendees/lib/attendee-status-presentation";
import { ALL_GUESTLISTS_SLUG } from "@/modules/attendees/lib/parse-attendee-route";
import {
  type AttendeeStatusGroup,
  getAttendeeStatusGroupCount,
} from "@/modules/attendees/lib/status-groups";

export type AttendeeListGuestlistOption = {
  id: string;
  name: string;
  slug: string;
};

export const getSelectedGuestlistLabel = ({
  guestlistSlug,
  guestlists,
  allGuestlistsLabel,
}: {
  guestlistSlug: string;
  guestlists: readonly AttendeeListGuestlistOption[];
  allGuestlistsLabel: string;
}): string => {
  if (guestlistSlug === ALL_GUESTLISTS_SLUG) return allGuestlistsLabel;
  return (
    guestlists.find((guestlist) => guestlist.slug === guestlistSlug)?.name ??
    allGuestlistsLabel
  );
};

export const getAttendeesVisibleCount = ({
  totalCount,
  rowCount,
}: {
  totalCount: number | null;
  rowCount: number;
}): number => totalCount ?? rowCount;

export type AttendeeGroupMetaModel = {
  count: number;
  tone: ReturnType<typeof getAttendeeStatusTone>;
  circleStatus: ReturnType<typeof getAttendeeStatusCircleStatus>;
};

export const buildAttendeeGroupMeta = (
  groupCounts: readonly AttendeeGroupCount[],
  status: AttendeeStatusGroup,
): AttendeeGroupMetaModel => ({
  count: getAttendeeStatusGroupCount(groupCounts, status),
  tone: getAttendeeStatusTone(status),
  circleStatus: getAttendeeStatusCircleStatus(status),
});

export type AttendeeRowState = {
  selected: boolean;
  ariaCurrent: "true" | undefined;
  ariaLabel: string;
  focusAttributeValue: string;
};

export const buildAttendeeRowState = ({
  row,
  selectedDisplayId,
  openLabel,
}: {
  row: { displayId: string; name: string };
  selectedDisplayId: string | null;
  openLabel: string;
}): AttendeeRowState => {
  const selected = row.displayId === selectedDisplayId;
  return {
    selected,
    ariaCurrent: selected ? "true" : undefined,
    ariaLabel: openLabel,
    focusAttributeValue: row.displayId,
  };
};
