import type { AttendeeListRowModel } from "../attendee.types";

export type AttendeeListRowProps = {
  row: AttendeeListRowModel;
  /** Hoisted from the list so 5,000 rows don't each subscribe to the sync store. */
  connected: boolean;
  onPress: (localId: string) => void;
};

/** FlashList recreates row objects; compare only rendered scalars and the stable callback. */
export const attendeeListRowPropsEqual = (
  previous: AttendeeListRowProps,
  next: AttendeeListRowProps,
): boolean =>
  previous.onPress === next.onPress &&
  previous.connected === next.connected &&
  previous.row.localId === next.row.localId &&
  previous.row.name === next.row.name &&
  previous.row.displayId === next.row.displayId &&
  previous.row.guestlistId === next.row.guestlistId &&
  previous.row.guestlistName === next.row.guestlistName &&
  previous.row.guestlistColor === next.row.guestlistColor &&
  previous.row.status === next.row.status &&
  previous.row.checkedIn === next.row.checkedIn &&
  previous.row.remarkCount === next.row.remarkCount &&
  previous.row.assignedCount === next.row.assignedCount &&
  previous.row.issuedCount === next.row.issuedCount &&
  previous.row.syncStatus === next.row.syncStatus &&
  previous.row.deletedRemotely === next.row.deletedRemotely;
