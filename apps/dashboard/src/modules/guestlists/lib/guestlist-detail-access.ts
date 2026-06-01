type GuestlistDetailModeKind = "empty" | "not-found" | "create" | "edit";
type GuestlistStatus = "ACTIVE" | "ARCHIVED";

type GuestlistDetailAccessInput = {
  modeKind: GuestlistDetailModeKind;
  status: GuestlistStatus | null;
  formSubmitting: boolean;
  eventArchived: boolean;
  viewOnly: boolean;
  canCreate: boolean;
  canUpdate: boolean;
  canArchive: boolean;
  canRestore: boolean;
};

export type GuestlistDetailAccess = {
  isArchivedGuestlist: boolean;
  detailsDisabled: boolean;
  canMutateSelectedGuestlist: boolean;
};

/** Resolves editability and footer-action visibility for the guestlist detail pane. */
export const resolveGuestlistDetailAccess = ({
  modeKind,
  status,
  formSubmitting,
  eventArchived,
  viewOnly,
  canCreate,
  canUpdate,
  canArchive,
  canRestore,
}: GuestlistDetailAccessInput): GuestlistDetailAccess => {
  const isArchivedGuestlist = status === "ARCHIVED";
  const detailsDisabled =
    formSubmitting ||
    eventArchived ||
    viewOnly ||
    (modeKind === "create" ? !canCreate : !canUpdate || isArchivedGuestlist);
  const canMutateSelectedGuestlist =
    modeKind === "create"
      ? canCreate && !eventArchived
      : modeKind === "edit"
        ? (canUpdate || canArchive || canRestore) && !eventArchived && !viewOnly
        : false;

  return {
    isArchivedGuestlist,
    detailsDisabled,
    canMutateSelectedGuestlist,
  };
};
