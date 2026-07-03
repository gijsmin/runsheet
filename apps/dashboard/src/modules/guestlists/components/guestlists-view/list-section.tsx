import type { ReactNode } from "react";
import type { GuestlistRecord } from "@/modules/guestlists/api/use-guestlists";
import {
  type GuestlistFilter,
  GuestlistListPanel,
} from "@/modules/guestlists/components/guestlist-list-panel";
import { LimitReachedBanner } from "@/modules/guestlists/components/guestlists-view/limit-reached-banner";

export const GuestlistsListSection = ({
  activeCount,
  activeGuestlistId,
  archivedCount,
  canArchive,
  canCreate,
  canReorder,
  canRestore,
  eventName,
  fetching,
  filter,
  filteredGuestlists,
  guestlists,
  hasError,
  isArchived,
  limit,
  limitReached,
  search,
  topbar,
  viewOnly,
  workspaceSlug,
  onArchiveGuestlist,
  onFilterChange,
  onReorderGuestlists,
  onRestoreGuestlist,
  onSearchChange,
  onSelectGuestlist,
  onStartCreate,
}: {
  activeCount: number;
  activeGuestlistId: string | null;
  archivedCount: number;
  canArchive: boolean;
  canCreate: boolean;
  canReorder: boolean;
  canRestore: boolean;
  eventName: string;
  fetching: boolean;
  filter: GuestlistFilter;
  filteredGuestlists: readonly GuestlistRecord[];
  guestlists: readonly GuestlistRecord[];
  hasError: boolean;
  isArchived: boolean;
  limit: number | null;
  limitReached: boolean;
  search: string;
  topbar: ReactNode;
  viewOnly: boolean;
  workspaceSlug: string;
  onArchiveGuestlist: (guestlistId: string) => void;
  onFilterChange: (filter: GuestlistFilter) => void;
  /** May return a promise; the hook awaits it so the optimistic reorder reverts on error. */
  onReorderGuestlists: (guestlistIds: string[]) => void;
  onRestoreGuestlist: (guestlistId: string) => void;
  onSearchChange: (search: string) => void;
  onSelectGuestlist: (guestlistId: string) => void;
  onStartCreate: () => void;
}) => (
  <>
    {topbar}
    {limitReached && limit !== null ? (
      <LimitReachedBanner
        workspaceSlug={workspaceSlug}
        eventName={eventName}
        limit={limit}
      />
    ) : null}
    <GuestlistListPanel
      guestlists={guestlists}
      filteredGuestlists={filteredGuestlists}
      activeGuestlistId={activeGuestlistId}
      search={search}
      filter={filter}
      activeCount={activeCount}
      archivedCount={archivedCount}
      isArchivedEvent={isArchived}
      viewOnly={viewOnly}
      canCreate={canCreate}
      canArchive={canArchive}
      canRestore={canRestore}
      canReorder={canReorder}
      limitReached={limitReached}
      fetching={fetching}
      hasError={hasError}
      onSearchChange={onSearchChange}
      onFilterChange={onFilterChange}
      onSelect={onSelectGuestlist}
      onCreate={onStartCreate}
      onArchive={onArchiveGuestlist}
      onRestore={onRestoreGuestlist}
      onReorder={onReorderGuestlists}
    />
  </>
);
