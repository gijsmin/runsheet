import type {
  AttendeeListSearch,
  AttendeeStatusFilter,
} from "@/modules/attendees/lib/attendee-list-search";

export type GuestlistOption = { id: string; name: string; slug: string };

export type AttendeesToolbarProps = {
  search: AttendeeListSearch;
  /** Guestlist scope slug from the path: `all` or a guestlist slug. */
  guestlistSlug: string;
  guestlists: readonly GuestlistOption[];
  visibleCount: number;
  totalCount: number | null;
  canCreate: boolean;
  onSearchChange: (search: AttendeeListSearch) => void;
  /** Navigate to a guestlist scope (`all` or a guestlist slug). */
  onSelectGuestlist: (slug: string) => void;
  onCreate: () => void;
};

export type AttendeeStatusLabeler = (value: AttendeeStatusFilter) => string;

export type FilterControlProps = {
  activeCount: number;
  guestlistSlug: string;
  guestlists: readonly GuestlistOption[];
  search: AttendeeListSearch;
  statusLabel: AttendeeStatusLabeler;
  onSearchChange: (search: AttendeeListSearch) => void;
  onSelectGuestlist: (slug: string) => void;
};
