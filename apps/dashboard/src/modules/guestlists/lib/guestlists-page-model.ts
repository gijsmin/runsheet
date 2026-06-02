import type { GuestlistRecord } from "@/modules/guestlists/api/use-guestlists";
import type { GuestlistFilter } from "@/modules/guestlists/components/guestlist-list-panel";
import type { GuestlistDetailMode } from "@/modules/guestlists/components/types";
import { getGuestlistDetailMode } from "@/modules/guestlists/lib/guestlist-list-state";
import type {
  GuestlistEditorRouteState,
  GuestlistEditorTab,
} from "@/modules/guestlists/lib/guestlist-route-state";

type GuestlistPageGuestlist = Pick<
  GuestlistRecord,
  "id" | "status" | "sortOrder" | "name" | "codePrefix"
>;

export type GuestlistPageCapabilityInput = {
  isArchived: boolean;
  guestlistsPerEventLimit: number | null;
  canCreatePermission: boolean;
  canUpdatePermission: boolean;
  canArchivePermission: boolean;
  canRestorePermission: boolean;
  canReorderPermission: boolean;
  canManageFieldsPermission: boolean;
};

export type GuestlistsPageModel<TGuestlist extends GuestlistPageGuestlist> = {
  guestlists: TGuestlist[];
  filteredGuestlists: TGuestlist[];
  selectedGuestlist: TGuestlist | null;
  activeGuestlistId: string | null;
  detailMode: GuestlistDetailMode;
  activeTab: GuestlistEditorTab;
  activeCount: number;
  archivedCount: number;
  hasGuestlists: boolean;
  canCreate: boolean;
  canUpdate: boolean;
  canArchive: boolean;
  canRestore: boolean;
  canReorder: boolean;
  limitReached: boolean;
  viewOnly: boolean;
};

export const buildGuestlistsPageModel = <
  TGuestlist extends GuestlistPageGuestlist,
>(args: {
  guestlists: readonly TGuestlist[];
  routeState: GuestlistEditorRouteState;
  filter: GuestlistFilter;
  search: string;
  fetching: boolean;
  capabilities: GuestlistPageCapabilityInput;
}): GuestlistsPageModel<TGuestlist> => {
  const guestlists = [...args.guestlists].sort(
    (left, right) => left.sortOrder - right.sortOrder,
  );
  const activeCount = guestlists.filter(
    (guestlist) => guestlist.status === "ACTIVE",
  ).length;
  const archivedCount = guestlists.length - activeCount;
  const routeState = args.routeState;
  const selectedGuestlist =
    routeState.kind === "edit"
      ? (guestlists.find(
          (guestlist) => guestlist.id === routeState.guestlistId,
        ) ?? null)
      : null;
  const limitReached =
    args.capabilities.guestlistsPerEventLimit !== null &&
    activeCount >= args.capabilities.guestlistsPerEventLimit;
  const canCreate =
    args.capabilities.canCreatePermission &&
    !args.capabilities.isArchived &&
    !limitReached;
  const canUpdate =
    args.capabilities.canUpdatePermission && !args.capabilities.isArchived;
  const canArchive =
    args.capabilities.canArchivePermission && !args.capabilities.isArchived;
  const canRestore =
    args.capabilities.canRestorePermission && !args.capabilities.isArchived;
  const canReorder =
    args.capabilities.canReorderPermission &&
    !args.capabilities.isArchived &&
    args.filter !== "archived" &&
    !args.search;

  return {
    guestlists,
    filteredGuestlists: filterPageGuestlists(
      guestlists,
      args.filter,
      args.search,
    ),
    selectedGuestlist,
    activeGuestlistId:
      routeState.kind === "edit" ? routeState.guestlistId : null,
    detailMode: getGuestlistDetailMode({
      routeState,
      selectedGuestlist: selectedGuestlist as GuestlistRecord | null,
      fetching: args.fetching,
      guestlistCount: guestlists.length,
    }),
    activeTab: routeState.kind === "edit" ? routeState.tab : "details",
    activeCount,
    archivedCount,
    hasGuestlists: guestlists.length > 0,
    canCreate,
    canUpdate,
    canArchive,
    canRestore,
    canReorder,
    limitReached,
    viewOnly:
      !args.capabilities.isArchived &&
      !args.capabilities.canCreatePermission &&
      !args.capabilities.canUpdatePermission &&
      !args.capabilities.canArchivePermission &&
      !args.capabilities.canRestorePermission &&
      !args.capabilities.canReorderPermission &&
      !args.capabilities.canManageFieldsPermission,
  };
};

const filterPageGuestlists = <TGuestlist extends GuestlistPageGuestlist>(
  guestlists: readonly TGuestlist[],
  filter: GuestlistFilter,
  search: string,
): TGuestlist[] => {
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
