export type MemberListStatusFilter = "all" | "active" | "pending";
export type MemberListEventAccessFilter =
  | "all"
  | "all-events"
  | "specific-events"
  | "no-event-access";
export type MemberListSortKey = "member" | "role";
export type MemberListSortDirection = "asc" | "desc";

export type MemberListFilters = {
  search: string;
  roleId: string | "all";
  status: MemberListStatusFilter;
  eventAccess: MemberListEventAccessFilter;
  sort: MemberListSortKey;
  dir: MemberListSortDirection;
};

export type MemberListRowForFiltering = {
  kind: "member" | "invitation";
  name: string;
  email: string;
  roleId: string;
  roleName: string;
  createdAt: string;
  eventAccess:
    | "all-events"
    | "specific-events"
    | "no-event-access"
    | "unavailable";
};

export const DEFAULT_MEMBER_LIST_FILTERS: MemberListFilters = {
  search: "",
  roleId: "all",
  status: "all",
  eventAccess: "all",
  sort: "member",
  dir: "asc",
};

export const readMemberListSortKey = (value: unknown): MemberListSortKey =>
  value === "member" || value === "role"
    ? value
    : DEFAULT_MEMBER_LIST_FILTERS.sort;

export const readMemberListSortDirection = (
  value: unknown,
): MemberListSortDirection =>
  value === "asc" || value === "desc" ? value : DEFAULT_MEMBER_LIST_FILTERS.dir;

/** Applies the MVP members-list filters to already-normalized row models. */
export const filterMemberListRows = <TRow extends MemberListRowForFiltering>(
  rows: readonly TRow[],
  filters: MemberListFilters,
): TRow[] => {
  const query = filters.search.trim().toLocaleLowerCase();
  return rows.filter((row) => {
    if (query.length > 0) {
      const haystack = `${row.name} ${row.email}`.toLocaleLowerCase();
      if (!haystack.includes(query)) return false;
    }
    if (filters.roleId !== "all" && row.roleId !== filters.roleId) {
      return false;
    }
    if (filters.status === "active" && row.kind !== "member") return false;
    if (filters.status === "pending" && row.kind !== "invitation") {
      return false;
    }
    if (
      filters.eventAccess !== "all" &&
      row.eventAccess !== filters.eventAccess
    ) {
      return false;
    }
    return true;
  });
};

/** Sorts active members alphabetically and pending invitations below them by newest invite first. */
export const sortMemberListRows = <TRow extends MemberListRowForFiltering>(
  rows: readonly TRow[],
  sorting: Pick<
    MemberListFilters,
    "sort" | "dir"
  > = DEFAULT_MEMBER_LIST_FILTERS,
): TRow[] =>
  [...rows].sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === "member" ? -1 : 1;
    if (
      a.kind === "invitation" &&
      sorting.sort === DEFAULT_MEMBER_LIST_FILTERS.sort &&
      sorting.dir === DEFAULT_MEMBER_LIST_FILTERS.dir
    ) {
      return Date.parse(b.createdAt) - Date.parse(a.createdAt);
    }

    const compared =
      sorting.sort === "role"
        ? compareText(a.roleName, b.roleName) || compareDefaultMemberText(a, b)
        : compareDefaultMemberText(a, b);

    if (compared !== 0) return sorting.dir === "asc" ? compared : -compared;
    if (a.kind === "invitation") {
      return Date.parse(b.createdAt) - Date.parse(a.createdAt);
    }
    return 0;
  });

const compareDefaultMemberText = (
  a: MemberListRowForFiltering,
  b: MemberListRowForFiltering,
): number => compareText(a.name, b.name) || compareText(a.email, b.email);

const compareText = (a: string, b: string): number =>
  a.localeCompare(b, undefined, { sensitivity: "base" });

export const isOpenPendingInvitation = (
  invitation: {
    status: string;
    expiresAt: string;
    acceptedAt?: string | null;
    revokedAt?: string | null;
  },
  now: Date,
): boolean =>
  invitation.status === "PENDING" &&
  !invitation.acceptedAt &&
  !invitation.revokedAt &&
  Date.parse(invitation.expiresAt) > now.getTime();
