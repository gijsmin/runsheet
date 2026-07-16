import type { AttendeeListRowModel } from "../attendee.types";

export type AttendeeListRowProps = {
  row: AttendeeListRowModel;
  /** Hoisted from the list so 5,000 rows don't each subscribe to the sync store. */
  connected: boolean;
  /** Event timezone — check-in times render in it, never the device's. */
  timezone: string;
  /** Split-view selection — neutral tint behind the open attendee's row. */
  selected?: boolean;
  onPress: (localId: string) => void;
};

/** FlashList recreates row objects; compare only rendered scalars and the stable callback. */
export const attendeeListRowPropsEqual = (
  previous: AttendeeListRowProps,
  next: AttendeeListRowProps,
): boolean =>
  previous.onPress === next.onPress &&
  previous.connected === next.connected &&
  previous.timezone === next.timezone &&
  previous.selected === next.selected &&
  previous.row.localId === next.row.localId &&
  previous.row.name === next.row.name &&
  previous.row.displayId === next.row.displayId &&
  previous.row.guestlistId === next.row.guestlistId &&
  previous.row.guestlistName === next.row.guestlistName &&
  previous.row.guestlistColor === next.row.guestlistColor &&
  previous.row.status === next.row.status &&
  previous.row.checkedInAt === next.row.checkedInAt &&
  previous.row.checkInPending === next.row.checkInPending &&
  previous.row.attendsSelectedDate === next.row.attendsSelectedDate &&
  previous.row.syncStatus === next.row.syncStatus &&
  previous.row.deletedRemotely === next.row.deletedRemotely;
