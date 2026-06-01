import type {
  CreateEventDateRow,
  CreateEventFormState,
  CreateEventGuestlistRow,
  CreateEventItemRow,
} from "./types";

export const buildCreateEventFormState = (
  overrides: Partial<CreateEventFormState> = {},
): CreateEventFormState => ({
  name: "",
  description: "",
  location: "",
  timezone: "Europe/Amsterdam",
  slug: "",
  dates: [],
  guestlists: [],
  items: [],
  ...overrides,
});

export const buildDateRow = (
  overrides: Partial<CreateEventDateRow> = {},
): CreateEventDateRow => ({
  id: "date-1",
  name: "Show day",
  startsAt: new Date("2026-06-01T10:00:00Z"),
  endsAt: new Date("2026-06-01T22:00:00Z"),
  isShowDay: true,
  ...overrides,
});

export const buildGuestlistRow = (
  overrides: Partial<CreateEventGuestlistRow> = {},
): CreateEventGuestlistRow => ({
  id: "guestlist-1",
  name: "Guests",
  description: "",
  color: "#2563EB",
  ...overrides,
});

export const buildItemRow = (
  overrides: Partial<CreateEventItemRow> = {},
): CreateEventItemRow => ({
  id: "item-1",
  name: "Ticket",
  description: "",
  category: "ACCESS",
  appliesToMode: "SPECIFIC_DATES",
  dateRowIds: ["date-1"],
  guestlistRowIds: [],
  quantityLimit: "",
  color: "",
  icon: "ticket",
  ...overrides,
});
