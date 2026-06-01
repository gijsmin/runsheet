import {
  DEFAULT_MEMBER_LIST_FILTERS,
  type MemberListEventAccessFilter,
  type MemberListFilters,
  type MemberListSortDirection,
  type MemberListSortKey,
  type MemberListStatusFilter,
} from "@/modules/workspaces/members/lib/member-list-filtering";

export type MembersListSearch = MemberListFilters;

const STATUS_VALUES: readonly MemberListStatusFilter[] = [
  "all",
  "active",
  "pending",
];
const EVENT_ACCESS_VALUES: readonly MemberListEventAccessFilter[] = [
  "all",
  "all-events",
  "specific-events",
  "no-event-access",
];
const SORT_VALUES: readonly MemberListSortKey[] = ["member", "role"];
const SORT_DIRECTION_VALUES: readonly MemberListSortDirection[] = [
  "asc",
  "desc",
];

export const parseMembersListSearch = (
  search: Record<string, unknown>,
): MembersListSearch => ({
  search:
    readString(search.search) ??
    readString(search.q) ??
    DEFAULT_MEMBER_LIST_FILTERS.search,
  roleId:
    readString(search.roleId) ??
    readString(search.role) ??
    DEFAULT_MEMBER_LIST_FILTERS.roleId,
  status:
    readEnum(search.status, STATUS_VALUES) ??
    DEFAULT_MEMBER_LIST_FILTERS.status,
  eventAccess:
    readEnum(search.eventAccess, EVENT_ACCESS_VALUES) ??
    readEnum(search.access, EVENT_ACCESS_VALUES) ??
    DEFAULT_MEMBER_LIST_FILTERS.eventAccess,
  sort: readEnum(search.sort, SORT_VALUES) ?? DEFAULT_MEMBER_LIST_FILTERS.sort,
  dir:
    readEnum(search.dir, SORT_DIRECTION_VALUES) ??
    DEFAULT_MEMBER_LIST_FILTERS.dir,
});

export const toMembersListSearchParams = (
  search: MembersListSearch,
): Record<string, string | undefined> => ({
  q: search.search.trim() || undefined,
  role: search.roleId === "all" ? undefined : search.roleId,
  status: search.status === "all" ? undefined : search.status,
  access: search.eventAccess === "all" ? undefined : search.eventAccess,
  sort:
    search.sort === DEFAULT_MEMBER_LIST_FILTERS.sort ? undefined : search.sort,
  dir: search.dir === DEFAULT_MEMBER_LIST_FILTERS.dir ? undefined : search.dir,
});

const readString = (value: unknown): string | undefined =>
  typeof value === "string" && value.length > 0 ? value : undefined;

const readEnum = <TValue extends string>(
  value: unknown,
  allowed: readonly TValue[],
): TValue | undefined =>
  typeof value === "string" && allowed.includes(value as TValue)
    ? (value as TValue)
    : undefined;
