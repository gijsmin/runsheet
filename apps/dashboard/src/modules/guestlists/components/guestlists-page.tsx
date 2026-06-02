import { GuestlistsView } from "@/modules/guestlists/components/guestlists-view";
import { useGuestlistsPageController } from "./guestlists-page/use-guestlists-page-controller";

/** Settings → Guestlists route container. The controller owns hooks + URL state;
 *  rendering stays delegated to GuestlistsView. */
export const GuestlistsPage = () => {
  const viewProps = useGuestlistsPageController();
  return <GuestlistsView {...viewProps} />;
};
