import type { ReactNode } from "react";
import { AttendeeDetailPane } from "@/modules/attendees/components/attendee-detail-pane";
import type { AttendeeDrawerRoute } from "@/modules/attendees/lib/parse-attendee-route";

export const renderAttendeeDetailPane = ({
  drawerRoute,
  guestlistSlug,
  onClose,
  onRefetchList,
}: {
  drawerRoute: AttendeeDrawerRoute;
  guestlistSlug: string;
  onClose: () => void;
  onRefetchList: () => void;
}): ReactNode => {
  if (drawerRoute.kind !== "attendee") return null;
  return (
    <AttendeeDetailPane
      guestlistSlug={guestlistSlug}
      drawerRoute={drawerRoute}
      onClose={onClose}
      onRefetchList={onRefetchList}
    />
  );
};
