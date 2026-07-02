import type { ItemRecord } from "@/modules/items/api/use-item-mutations";

export type ItemCategory =
  | "ACCESS"
  | "VOUCHER"
  | "LOGISTICS"
  | "EQUIPMENT"
  | "MERCH"
  | "OTHER";

export type ItemAppliesToMode = "SPECIFIC_DATES" | "NOT_DATE_SPECIFIC";

export type ItemAssignmentScope =
  | "ATTENDEES"
  | "ORDERS"
  | "ATTENDEES_AND_ORDERS"
  | "OPERATIONAL";

export type ItemQuantityLimitMode = "UNLIMITED" | "TOTAL" | "PER_DATE";

export type ItemStatus = "ACTIVE" | "ARCHIVED";

export type ItemFilter = "active" | "archived" | "all";

export type ItemTab = "details" | "rules";

export type ItemIconKey = string;

export type ItemDateScope = "all" | "selected";
export type ItemGuestlistScope = "all" | "selected";

export type PerDateLimitEntry = { eventDateId: string; limit: number };

export type EventDateOption = {
  id: string;
  startsAt?: string | null;
  endsAt?: string | null;
  name?: string | null;
};

export type GuestlistOption = {
  id: string;
  name: string;
  color?: string | null;
  activeCount?: number | null;
};

export type ItemDraft = {
  name: string;
  description: string;
  category: ItemCategory;
  color: string;
  icon: ItemIconKey;
  appliesToMode: ItemAppliesToMode;
  assignmentScope: ItemAssignmentScope;
  assignableToAttendees: boolean;
  assignableToOrders: boolean;
  quantityLimitMode: ItemQuantityLimitMode;
  quantityLimit: number | null;
  dateScope: ItemDateScope;
  selectedDateIds: string[];
  guestlistScope: ItemGuestlistScope;
  selectedGuestlistIds: string[];
  perDateLimits: PerDateLimitEntry[];
  /** @deprecated retained for API payload mapping; use dateScope + selectedDateIds */
  eventDateIds: string[];
  /** @deprecated retained for API payload mapping; use guestlistScope + selectedGuestlistIds */
  guestlistIds: string[];
};

export type ItemDetailMode =
  | { kind: "empty" }
  | { kind: "create" }
  | { kind: "edit"; item: ItemRecord }
  | { kind: "not-found" };

export type PendingItemAction =
  | { kind: "select"; itemId: string }
  | { kind: "create" }
  | { kind: "close" }
  | { kind: "archive"; itemId: string }
  | { kind: "restore"; itemId: string };
