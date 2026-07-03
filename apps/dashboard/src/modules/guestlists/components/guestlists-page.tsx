import { GuestlistsView } from "@/modules/guestlists/components/guestlists-view";
import type { GuestlistListSearch } from "@/modules/guestlists/lib/guestlist-list-search";
import { useGuestlistsPageController } from "./guestlists-page/use-guestlists-page-controller";

type GuestlistsPageProps = {
  /** Validated list search (filter + text) from the owning route. */
  search: GuestlistListSearch;
  /** Update the current route's search in place (owned by the route file). */
  onSearchChange: (search: GuestlistListSearch) => void;
};

/** Settings → Guestlists route container. The controller owns hooks + derives
 *  its list state from the route search; rendering stays delegated to
 *  GuestlistsView. */
export const GuestlistsPage = ({
  search,
  onSearchChange,
}: GuestlistsPageProps) => {
  const viewProps = useGuestlistsPageController({ search, onSearchChange });
  return <GuestlistsView {...viewProps} />;
};
