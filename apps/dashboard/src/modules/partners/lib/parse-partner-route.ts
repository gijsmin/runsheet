import type { PartnerType } from "@/modules/partners/lib/partner-types";
import { PARTNER_TYPE_VALUES } from "@/modules/partners/lib/partner-types";

/** Status tab over the bounded partner list. Counts + visible rows are derived
 *  client-side from a single `includeArchived: true` fetch (Task 01 decision). */
export type PartnerStatusTab = "active" | "archived" | "all";

/** Type filter value: `"all"` (no server filter) or a concrete `PartnerType`. */
export type PartnerTypeFilter = "all" | PartnerType;

/** Validated partners-list route search state. */
export type PartnersListSearch = {
  search: string;
  status: PartnerStatusTab;
  type: PartnerTypeFilter;
};

export const DEFAULT_PARTNERS_LIST_SEARCH: PartnersListSearch = {
  search: "",
  status: "active",
  type: "all",
};

const STATUS_TAB_VALUES: readonly PartnerStatusTab[] = [
  "active",
  "archived",
  "all",
];

const TYPE_FILTER_VALUES: readonly PartnerTypeFilter[] = [
  "all",
  ...PARTNER_TYPE_VALUES,
];

/** Validates raw URL search params into the partners-list search state. */
export const parsePartnersListSearch = (
  search: Record<string, unknown>,
): PartnersListSearch => ({
  search:
    readString(search.search) ??
    readString(search.q) ??
    DEFAULT_PARTNERS_LIST_SEARCH.search,
  status:
    readEnum(search.status, STATUS_TAB_VALUES) ??
    DEFAULT_PARTNERS_LIST_SEARCH.status,
  type:
    readEnum(search.type, TYPE_FILTER_VALUES) ??
    DEFAULT_PARTNERS_LIST_SEARCH.type,
});

/** Drawer route targets carried by the partners route's optional segments.
 *  Task 12 owns the drawer body; this task only opens/closes the segment. */
export type PartnersDrawerRoute =
  | { kind: "list" }
  | { kind: "create" }
  | {
      kind: "partner";
      partnerId: string;
      tab: "details" | "contacts" | "activity";
    }
  | { kind: "editPartner"; partnerId: string }
  | { kind: "createContact"; partnerId: string }
  | { kind: "editContact"; partnerId: string; contactId: string };

const CREATE_SEGMENT = "new";
const CONTACTS_SEGMENT = "contacts";
const EDIT_SEGMENT = "edit";
const ACTIVITY_SEGMENT = "activity";

/** Discriminates the partners child route params into the supported targets. */
export const parsePartnersDrawerRoute = (args: {
  drawerSegment?: string | undefined;
  drawerDetailSegment?: string | undefined;
  drawerTabSegment?: string | undefined;
}): PartnersDrawerRoute => {
  if (args.drawerSegment === undefined) return { kind: "list" };
  if (args.drawerSegment === CREATE_SEGMENT) return { kind: "create" };

  if (args.drawerDetailSegment === undefined) {
    return {
      kind: "partner",
      partnerId: args.drawerSegment,
      tab: "details",
    };
  }
  if (
    args.drawerDetailSegment === CONTACTS_SEGMENT &&
    args.drawerTabSegment === undefined
  ) {
    return {
      kind: "partner",
      partnerId: args.drawerSegment,
      tab: "contacts",
    };
  }
  if (
    args.drawerDetailSegment === CONTACTS_SEGMENT &&
    args.drawerTabSegment === CREATE_SEGMENT
  ) {
    return { kind: "createContact", partnerId: args.drawerSegment };
  }
  if (
    args.drawerDetailSegment === CONTACTS_SEGMENT &&
    args.drawerTabSegment !== undefined
  ) {
    return {
      kind: "editContact",
      partnerId: args.drawerSegment,
      contactId: args.drawerTabSegment,
    };
  }
  if (
    args.drawerDetailSegment === EDIT_SEGMENT &&
    args.drawerTabSegment === undefined
  ) {
    return { kind: "editPartner", partnerId: args.drawerSegment };
  }
  if (
    args.drawerDetailSegment === ACTIVITY_SEGMENT &&
    args.drawerTabSegment === undefined
  ) {
    return {
      kind: "partner",
      partnerId: args.drawerSegment,
      tab: "activity",
    };
  }
  return { kind: "list" };
};

const readString = (value: unknown): string | undefined =>
  typeof value === "string" && value.length > 0 ? value : undefined;

const readEnum = <TValue extends string>(
  value: unknown,
  allowed: readonly TValue[],
): TValue | undefined =>
  typeof value === "string" && allowed.includes(value as TValue)
    ? (value as TValue)
    : undefined;
