import { AttendeeDetailDrawer } from "@/modules/attendees/components/attendee-detail-drawer";
import {
  DetailPaneFallback,
  ErrorBody,
  LoadingBody,
  NotFoundBody,
} from "@/modules/attendees/components/attendee-detail-pane/fallbacks";
import { useAttendeeDetailPaneModel } from "@/modules/attendees/components/attendee-detail-pane/use-attendee-detail-pane-model";
import type { OpenAttendeeDrawerRoute } from "@/modules/attendees/lib/parse-attendee-route";

type AttendeeDetailPaneProps = {
  /** Guestlist scope slug from the path; threaded to the in-pane tab links. */
  guestlistSlug: string;
  drawerRoute: OpenAttendeeDrawerRoute;
  onClose: () => void;
  /** Refetch the list + group counts after a mutation changes the attendee. */
  onRefetchList: () => void;
};

/**
 * Detail-pane container (spec 0029 §UI Notes). The route addresses the attendee
 * by rendered display id (`CRW-12`), so this resolves the display id to the
 * attendee record, then loads `useAttendeeDetail` by canonical UUID and resolves
 * the attendee's current-guestlist ACTIVE custom fields via `useGuestlists`
 * (mirroring Task 11). The canonical event UUID comes from `EventProvider`
 * (never the slug). Delegates rendering to the prop-driven `AttendeeDetailDrawer`;
 * close returns to the list (handled by the route).
 */
export const AttendeeDetailPane = ({
  guestlistSlug,
  drawerRoute,
  onClose,
  onRefetchList,
}: AttendeeDetailPaneProps) => {
  const model = useAttendeeDetailPaneModel({
    guestlistSlug,
    drawerRoute,
    onRefetchList,
  });

  if (model.loading) {
    return (
      <DetailPaneFallback onClose={onClose}>
        <LoadingBody />
      </DetailPaneFallback>
    );
  }

  if (model.error) {
    return (
      <DetailPaneFallback onClose={onClose}>
        <ErrorBody />
      </DetailPaneFallback>
    );
  }

  if (!model.drawerProps) {
    return (
      <DetailPaneFallback onClose={onClose}>
        <NotFoundBody />
      </DetailPaneFallback>
    );
  }

  return <AttendeeDetailDrawer {...model.drawerProps} onClose={onClose} />;
};
