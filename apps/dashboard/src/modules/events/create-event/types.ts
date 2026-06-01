import type { EventDateDraft } from "@/modules/events/lib/event-date-draft";

export type CreateEventReadiness =
  | "empty"
  | "basics"
  | "validation"
  | "dates"
  | "ready"
  | "items";

/** Create-flow date rows reuse the shared inline-editor draft model. */
export type CreateEventDateRow = EventDateDraft;

export type CreateEventGuestlistRow = {
  id: string;
  name: string;
  description: string;
  color: string;
};

export type CreateEventItemRow = {
  id: string;
  name: string;
  description: string;
  category:
    | "ACCESS"
    | "VOUCHER"
    | "LOGISTICS"
    | "EQUIPMENT"
    | "MERCH"
    | "OTHER";
  appliesToMode: "SPECIFIC_DATES" | "NOT_DATE_SPECIFIC";
  assignmentScope?:
    | "ATTENDEES"
    | "ORDERS"
    | "ATTENDEES_AND_ORDERS"
    | "OPERATIONAL";
  quantityLimitMode?: "UNLIMITED" | "TOTAL" | "PER_DATE";
  dateRowIds: string[];
  guestlistRowIds: string[];
  quantityLimit: string;
  color: string;
  icon: string;
};

export type CreateEventFormState = {
  name: string;
  description: string;
  location: string;
  timezone: string;
  slug: string;
  dates: CreateEventDateRow[];
  guestlists: CreateEventGuestlistRow[];
  items: CreateEventItemRow[];
};

export type CreateEventPayload = {
  name: string;
  description?: string | null;
  location?: string | null;
  timezone: string;
  slug?: string;
  dates: Array<{
    name?: string | null;
    startsAt: string;
    endsAt: string;
    isShowDay: boolean;
  }>;
  guestlists: Array<{
    name: string;
    description?: string | null;
    color?: string | null;
  }>;
  items?: Array<{
    name: string;
    description?: string | null;
    category: CreateEventItemRow["category"];
    appliesToMode: CreateEventItemRow["appliesToMode"];
    assignmentScope?: NonNullable<CreateEventItemRow["assignmentScope"]>;
    quantityLimitMode?: NonNullable<CreateEventItemRow["quantityLimitMode"]>;
    eventDateIndices?: number[];
    guestlistIndices?: number[];
    quantityLimit?: number | null;
    color?: string | null;
    icon?: string | null;
  }>;
};
