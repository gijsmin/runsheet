import type { AttendeeListRowModel } from "../attendee.types";

export type AttendeeListRowProps = {
  row: AttendeeListRowModel;
  onPress: (localId: string) => void;
};

/** FlashList recreates row objects; compare only rendered scalars and the stable callback. */
export const attendeeListRowPropsEqual = (
  previous: AttendeeListRowProps,
  next: AttendeeListRowProps,
): boolean =>
  previous.onPress === next.onPress &&
  previous.row.localId === next.row.localId &&
  previous.row.name === next.row.name &&
  previous.row.displayId === next.row.displayId &&
  previous.row.guestlistId === next.row.guestlistId &&
  previous.row.guestlistName === next.row.guestlistName &&
  previous.row.guestlistColor === next.row.guestlistColor &&
  previous.row.status === next.row.status &&
  previous.row.checkedIn === next.row.checkedIn &&
  previous.row.syncStatus === next.row.syncStatus &&
  previous.row.deletedRemotely === next.row.deletedRemotely;
