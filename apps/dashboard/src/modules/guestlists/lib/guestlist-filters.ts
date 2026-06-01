import type { GuestlistRecord } from "@/modules/guestlists/api/use-guestlists";
import type { GuestlistFilter } from "@/modules/guestlists/components/guestlist-list-panel";

export const filterGuestlists = (
  guestlists: readonly GuestlistRecord[],
  filter: GuestlistFilter,
  search: string,
): GuestlistRecord[] => {
  const normalized = search.trim().toLocaleLowerCase();
  return guestlists.filter((guestlist) => {
    const statusMatches =
      filter === "all" ||
      guestlist.status === (filter === "active" ? "ACTIVE" : "ARCHIVED");
    const searchMatches =
      normalized.length === 0 ||
      guestlist.name.toLocaleLowerCase().includes(normalized) ||
      guestlist.codePrefix.toLocaleLowerCase().includes(normalized);
    return statusMatches && searchMatches;
  });
};
