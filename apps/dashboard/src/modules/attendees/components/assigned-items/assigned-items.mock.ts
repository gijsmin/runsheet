import type {
  AssignableItemOption,
  AssignedItemStatus,
  AssignedItemsCapabilities,
  EventDateOption,
  EventDateRangeOption,
  GroupableAssignedItem,
} from "@/modules/attendees/lib/assigned-items-types";

/**
 * Isolated Storybook mock data for the assigned-items surfaces, mirroring the
 * design references. Issue/downloadable fields here are mock-only — they never
 * exist in production (see assigned-items-types). Use {@link FULL_CAPABILITIES}
 * to exercise the rich design; {@link PRODUCTION_CAPABILITIES} for the live
 * (approved-only, no issue/download) behavior.
 */

export const FULL_CAPABILITIES: AssignedItemsCapabilities = {
  canApproveAssignments: true,
  canManageApprovals: true,
  issuingEnabled: true,
  downloadEnabled: true,
};

export const MOCK_TIMEZONE = "America/New_York";

const ISSUE = {
  issuedAt: "2026-06-15T09:00:00.000Z",
  issuedByName: "Jules R.",
};

export const MOCK_EVENT_DATES: EventDateOption[] = [
  { id: "d-weekend", label: "Weekend" },
  { id: "d-sat", label: "Sat Jun 20", sublabel: "Saturday" },
  { id: "d-sun", label: "Sun Jun 21", sublabel: "Sunday" },
  { id: "d-mon", label: "Mon Jun 22", sublabel: "Monday" },
];

/** Distinct start times so contexts sort chronologically (chip + editor order). */
const DATE_STARTS: Record<string, string> = {
  "d-weekend": "2026-06-19T12:00:00.000Z",
  "d-sat": "2026-06-20T12:00:00.000Z",
  "d-sun": "2026-06-21T12:00:00.000Z",
  "d-mon": "2026-06-22T12:00:00.000Z",
};

const SATSUN: EventDateOption[] = [
  { id: "d-sat", label: "Sat Jun 20", sublabel: "Saturday" },
  { id: "d-sun", label: "Sun Jun 21", sublabel: "Sunday" },
];
/** Weekend + both days — matches the assign-design date chips. */
const WEEKEND_DAYS: EventDateOption[] = [
  { id: "d-weekend", label: "Weekend" },
  { id: "d-sat", label: "Sat Jun 20", sublabel: "Saturday" },
  { id: "d-sun", label: "Sun Jun 21", sublabel: "Sunday" },
];
/** A lone valid date — exercises the read-only date control. */
const WEEKEND_ONLY: EventDateOption[] = [{ id: "d-weekend", label: "Weekend" }];

export const MOCK_ELIGIBLE_ITEMS: AssignableItemOption[] = [
  {
    id: "i-vip-cred",
    name: "VIP credential",
    category: "Credential",
    icon: "key",
    color: "#5E6AD2",
    supportsDates: false,
    dates: [],
  },
  {
    id: "i-backstage",
    name: "Backstage Wristband",
    category: "Wristband",
    icon: "wristband",
    color: "#8B5CF6",
    supportsDates: true,
    dates: SATSUN,
  },
  {
    id: "i-vip-band",
    name: "VIP Wristband",
    category: "Wristband",
    icon: "wristband",
    color: "#8B5CF6",
    supportsDates: true,
    dates: SATSUN,
  },
  {
    id: "i-weekend-ticket",
    name: "Weekend Ticket",
    category: "Ticket",
    icon: "ticket",
    color: "#2F80ED",
    supportsDates: true,
    dates: WEEKEND_DAYS,
  },
  {
    id: "i-parking",
    name: "Weekend Parking Ticket",
    category: "Parking",
    icon: "parking",
    color: "#1A5FBF",
    supportsDates: true,
    dates: WEEKEND_ONLY,
  },
  {
    id: "i-meal",
    name: "Meal voucher",
    category: "Meal",
    icon: "meal",
    color: "#00B86C",
    supportsDates: true,
    dates: WEEKEND_DAYS,
  },
];

const itemById = (
  id: string,
): {
  id: string;
  name: string;
  category: string;
  icon: string;
  color: string;
} => {
  const found = MOCK_ELIGIBLE_ITEMS.find((item) => item.id === id);
  if (!found) throw new Error(`mock item not found: ${id}`);
  return {
    id: found.id,
    name: found.name,
    category: found.category ?? "",
    icon: found.icon ?? "",
    color: found.color ?? "",
  };
};

const dateById = (id: string | null): GroupableAssignedItem["eventDate"] => {
  if (!id) return null;
  const found = MOCK_EVENT_DATES.find((date) => date.id === id);
  if (!found) return null;
  const startsAt = DATE_STARTS[found.id] ?? "2026-06-20T12:00:00.000Z";
  return {
    id: found.id,
    name: found.label,
    startsAt,
    endsAt: null,
  };
};

let seq = 0;
const copies = (args: {
  itemId: string;
  dateId: string | null;
  count: number;
  status?: AssignedItemStatus;
  issued?: boolean;
  downloadable?: boolean;
  createdAt?: string;
  assignedByName?: string | null;
}): GroupableAssignedItem[] => {
  const item = itemById(args.itemId);
  const date = dateById(args.dateId);
  return Array.from({ length: args.count }, () => {
    seq += 1;
    return {
      id: `ai-${seq}`,
      status: args.status ?? "APPROVED",
      createdAt: args.createdAt ?? "2026-06-14T10:00:00.000Z",
      updatedAt: args.issued ? ISSUE.issuedAt : (args.createdAt ?? null),
      assignedByName: args.assignedByName ?? null,
      deletedAt: null,
      issue: args.issued ? { ...ISSUE } : null,
      downloadable: args.downloadable ? { available: true } : null,
      item: { ...item, description: descriptionFor(args.itemId) },
      eventDate: date,
    } satisfies GroupableAssignedItem;
  });
};

const descriptionFor = (itemId: string): string => {
  switch (itemId) {
    case "i-vip-cred":
      return "Backstage access";
    case "i-backstage":
      return "Backstage A";
    case "i-vip-band":
      return "VIP area";
    case "i-weekend-ticket":
      return "General Admission";
    case "i-parking":
      return "Lot A";
    case "i-meal":
      return "Catering deck";
    default:
      return "";
  }
};

/** The 6-row design dataset (items-tab.png): 9 total copies, 1 pending review. */
export const MOCK_ASSIGNED_ITEMS: GroupableAssignedItem[] = [
  ...copies({
    itemId: "i-backstage",
    dateId: "d-sat",
    count: 1,
    issued: true,
    assignedByName: "Jules R.",
  }),
  ...copies({
    itemId: "i-vip-band",
    dateId: "d-sun",
    count: 1,
    status: "PENDING",
    assignedByName: "Jules R.",
  }),
  ...copies({
    itemId: "i-weekend-ticket",
    dateId: "d-weekend",
    count: 2,
    issued: true,
    downloadable: true,
  }),
  ...copies({
    itemId: "i-parking",
    dateId: "d-weekend",
    count: 1,
    issued: true,
    downloadable: true,
    assignedByName: "Jules R.",
  }),
  ...copies({
    itemId: "i-meal",
    dateId: "d-sat",
    count: 2,
    issued: true,
    downloadable: true,
    assignedByName: "Jules R.",
  }),
  ...copies({
    itemId: "i-meal",
    dateId: "d-sun",
    count: 2,
    issued: true,
    downloadable: true,
    assignedByName: "Jules R.",
  }),
];

/**
 * Approval-lifecycle dataset exercising every status plus a mixed-status group:
 * an approved row, a pending row, a declined row, a revoked row (only under the
 * Revoked filter), and a qty-2 group mixing pending + approved.
 */
export const MOCK_APPROVAL_ITEMS: GroupableAssignedItem[] = [
  ...copies({ itemId: "i-backstage", dateId: "d-sat", count: 1 }),
  ...copies({
    itemId: "i-vip-band",
    dateId: "d-sun",
    count: 1,
    status: "PENDING",
  }),
  ...copies({
    itemId: "i-parking",
    dateId: "d-weekend",
    count: 1,
    status: "DECLINED",
  }),
  ...copies({
    itemId: "i-meal",
    dateId: "d-sat",
    count: 1,
    status: "REVOKED",
  }),
  ...copies({
    itemId: "i-weekend-ticket",
    dateId: "d-weekend",
    count: 1,
    status: "APPROVED",
  }),
  ...copies({
    itemId: "i-weekend-ticket",
    dateId: "d-weekend",
    count: 1,
    status: "PENDING",
  }),
];

/** A date-specific item wired to 20 dates, for the many-date list/summary. */
const MOCK_20_EVENT_DATES: EventDateOption[] = Array.from(
  { length: 20 },
  (_, index) => ({
    id: `d20-${index + 1}`,
    label: `Jun ${index + 1}`,
    sublabel:
      index < 2 ? "Load-in" : index > 17 ? "Load-out" : `Day ${index - 1}`,
  }),
);

export const MOCK_RANGES: EventDateRangeOption[] = [
  {
    id: "r-weekend",
    label: "Full weekend",
    sublabel: "Jun 20 – 21",
    eventDateIds: ["d-sat", "d-sun"],
  },
  {
    id: "r-event",
    label: "Full event",
    sublabel: "Jun 18 – 22",
    eventDateIds: ["d-weekend", "d-sat", "d-sun"],
  },
];

export const MOCK_MANY_DATE_ITEM: AssignableItemOption = {
  id: "i-day-pass",
  name: "Day crew pass",
  category: "Credential",
  icon: "key",
  color: "#5E6AD2",
  supportsDates: true,
  dates: MOCK_20_EVENT_DATES,
};

/**
 * Design-accurate assign-dialog fixtures, mirroring the assign PNGs exactly:
 * Weekend Ticket (Access, no date), Meal Voucher (Voucher, Fri–Sun 21–23 Jun),
 * Drink Tokens (Voucher, 14 dates Jun 5–18 with the two weekends marked as show
 * days). Kept separate from {@link MOCK_ELIGIBLE_ITEMS} so the assign stories can
 * render the designs without disturbing the edit-form / items-tab fixtures.
 */
const titleCaseWeekday = (weekday: string): string =>
  weekday.charAt(0) + weekday.slice(1).toLowerCase();

const designDate = (
  id: string,
  weekday: string,
  dayLabel: string,
  isShowDay = true,
): EventDateOption => ({
  id,
  label: `${titleCaseWeekday(weekday)} ${dayLabel}`,
  weekday,
  dayLabel,
  isShowDay,
});

const MEAL_VOUCHER_DATES: EventDateOption[] = [
  designDate("mv-fri", "FRI", "21 Jun"),
  designDate("mv-sat", "SAT", "22 Jun"),
  designDate("mv-sun", "SUN", "23 Jun"),
];

const DRINK_WEEKDAYS = [
  "FRI",
  "SAT",
  "SUN",
  "MON",
  "TUE",
  "WED",
  "THU",
  "FRI",
  "SAT",
  "SUN",
  "MON",
  "TUE",
  "WED",
  "THU",
];
/** The two weekends (Fri/Sat/Sun) are the show days — the rest are off days. */
const DRINK_SHOW_DAY_INDEXES = new Set([0, 1, 2, 7, 8, 9]);

const DRINK_TOKEN_DATES: EventDateOption[] = DRINK_WEEKDAYS.map(
  (weekday, index) =>
    designDate(
      `dt-${index + 5}`,
      weekday,
      `${index + 5} Jun`,
      DRINK_SHOW_DAY_INDEXES.has(index),
    ),
);

const MOCK_NO_DATE_ITEM: AssignableItemOption = {
  id: "i-weekend-ticket-access",
  name: "Weekend Ticket",
  category: "Access",
  icon: "ticket",
  color: "#5E6AD2",
  supportsDates: false,
  dates: [],
};

const MOCK_PER_DATE_ITEM: AssignableItemOption = {
  id: "i-meal-voucher",
  name: "Meal Voucher",
  category: "Voucher",
  icon: "meal",
  color: "#F2994A",
  supportsDates: true,
  dates: MEAL_VOUCHER_DATES,
};

const MOCK_MANY_DATE_VOUCHER: AssignableItemOption = {
  id: "i-drink-tokens",
  name: "Drink Tokens",
  category: "Voucher",
  icon: "drink",
  color: "#B4631C",
  supportsDates: true,
  dates: DRINK_TOKEN_DATES,
};

/**
 * Realistic named-date schedule (17 dates: 10 build-up, 2 show, 5 build-off) —
 * exercises the many-date grid with long, wrapping labels like a live event.
 * Only the show days carry `isShowDay`.
 */
// Weekday cycle so each named day still carries a FRI/SAT/… prefix (the real
// mapper derives this from the date's startsAt — named dates included).
const WEEKDAY_CYCLE = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
const cycleWeekday = (index: number): string =>
  WEEKDAY_CYCLE[index % WEEKDAY_CYCLE.length] ?? "MON";

const NAMED_SCHEDULE_DATES: EventDateOption[] = [
  ...Array.from({ length: 10 }, (_, index) => ({
    id: `bu-${index + 1}`,
    label: `Build-up Day ${index + 1}`,
    weekday: cycleWeekday(index),
    dayLabel: `Build-up Day ${index + 1}`,
    isShowDay: false,
  })),
  ...Array.from({ length: 2 }, (_, index) => ({
    id: `show-${index + 1}`,
    label: `Show Day ${index + 1}`,
    weekday: cycleWeekday(10 + index),
    dayLabel: `Show Day ${index + 1}`,
    isShowDay: true,
  })),
  ...Array.from({ length: 5 }, (_, index) => ({
    id: `bo-${index + 1}`,
    label: `Build-off Day ${index + 1}`,
    weekday: cycleWeekday(12 + index),
    dayLabel: `Build-off Day ${index + 1}`,
    isShowDay: false,
  })),
];

const MOCK_NAMED_MANY_DATE_ITEM: AssignableItemOption = {
  id: "i-day-crew-pass",
  name: "Day Crew Pass",
  category: "Access",
  icon: "key",
  color: "#5E6AD2",
  supportsDates: true,
  dates: NAMED_SCHEDULE_DATES,
};

/** The full eligible list used by the assign-dialog design stories. */
export const MOCK_ASSIGN_DESIGN_ITEMS: AssignableItemOption[] = [
  MOCK_NO_DATE_ITEM,
  MOCK_PER_DATE_ITEM,
  MOCK_MANY_DATE_VOUCHER,
  MOCK_NAMED_MANY_DATE_ITEM,
];

/** A 22-row dataset (20 day passes + 2 others) for the 20-date Items-tab story. */
export const MOCK_20_DATE_ITEMS: GroupableAssignedItem[] = [
  ...MOCK_20_EVENT_DATES.flatMap((date) =>
    copies({
      itemId: "i-meal",
      dateId: null,
      count: 1,
      issued: true,
      downloadable: true,
    }).map<GroupableAssignedItem>((copy) => ({
      ...copy,
      item: {
        id: MOCK_MANY_DATE_ITEM.id,
        name: MOCK_MANY_DATE_ITEM.name,
        category: MOCK_MANY_DATE_ITEM.category ?? "",
        icon: MOCK_MANY_DATE_ITEM.icon ?? null,
        color: MOCK_MANY_DATE_ITEM.color ?? null,
        description: "All-areas",
      },
      eventDate: {
        id: date.id,
        name: date.label,
        startsAt: "2026-06-20T12:00:00.000Z",
        endsAt: null,
      },
    })),
  ),
  ...copies({
    itemId: "i-weekend-ticket",
    dateId: "d-weekend",
    count: 2,
    status: "PENDING",
  }),
  ...copies({
    itemId: "i-parking",
    dateId: "d-weekend",
    count: 1,
    issued: true,
  }),
];

// --- Design-refresh Items-tab fixtures (grouped row + inline editor) ---

const pad = (value: number): string => String(value).padStart(2, "0");

/** Meal voucher across 17 dates, first 14 issued — matches items-list(-many).png. */
const MEAL_VOUCHER_17: GroupableAssignedItem[] = Array.from(
  { length: 17 },
  (_, index) => {
    seq += 1;
    const day = index + 1;
    const issued = index < 14;
    return {
      id: `mv-${seq}`,
      status: "APPROVED",
      createdAt: "2026-06-14T10:00:00.000Z",
      updatedAt: issued ? ISSUE.issuedAt : "2026-06-14T10:00:00.000Z",
      assignedByName: "Jules R.",
      deletedAt: null,
      issue: issued ? { ...ISSUE } : null,
      downloadable: { available: true },
      item: {
        id: "i-meal",
        name: "Meal voucher",
        category: "Meal",
        description: "Catering deck",
        icon: "meal",
        color: "#00B86C",
      },
      eventDate: {
        id: `mv-d${day}`,
        name: `Jun ${day}`,
        startsAt: `2026-06-${pad(day)}T12:00:00.000Z`,
        endsAt: null,
      },
    } satisfies GroupableAssignedItem;
  },
);

const crewTshirts = (count: number): GroupableAssignedItem[] =>
  Array.from({ length: count }, () => {
    seq += 1;
    return {
      id: `crew-${seq}`,
      status: "APPROVED",
      createdAt: "2026-06-14T10:00:00.000Z",
      updatedAt: "2026-06-14T10:00:00.000Z",
      assignedByName: "Jules R.",
      deletedAt: null,
      issue: null,
      downloadable: null,
      item: {
        id: "i-crew",
        name: "Crew T-shirt",
        category: "Apparel",
        description: "Size M",
        icon: "shirt",
        color: "#9333EA",
      },
      eventDate: null,
    } satisfies GroupableAssignedItem;
  });

/** The six-row design list (items-list.png): a 17-date Meal voucher (14 issued),
 *  weekend ticket + parking (all issued), two not-date-specific items, and a
 *  pending Backstage Wristband. */
export const MOCK_TAB_ITEMS: GroupableAssignedItem[] = [
  ...MEAL_VOUCHER_17,
  ...copies({
    itemId: "i-weekend-ticket",
    dateId: "d-weekend",
    count: 2,
    issued: true,
    downloadable: true,
  }),
  ...copies({
    itemId: "i-parking",
    dateId: "d-weekend",
    count: 1,
    issued: true,
    downloadable: true,
    assignedByName: "Jules R.",
  }),
  ...copies({
    itemId: "i-vip-band",
    dateId: null,
    count: 1,
    assignedByName: "Jules R.",
  }),
  ...crewTshirts(2),
  ...copies({
    itemId: "i-backstage",
    dateId: "d-sun",
    count: 1,
    status: "PENDING",
    assignedByName: "Jules R.",
  }),
];

/** Editor-focused Meal voucher — Sat fully issued (locked), Sun partially issued
 *  (drives the guard / unsaved stories), Mon open — plus a couple of context
 *  rows. */
export const MOCK_TAB_EDITOR_ITEMS: GroupableAssignedItem[] = [
  ...copies({
    itemId: "i-weekend-ticket",
    dateId: "d-weekend",
    count: 2,
    issued: true,
  }),
  ...copies({ itemId: "i-meal", dateId: "d-sat", count: 2, issued: true }),
  ...copies({ itemId: "i-meal", dateId: "d-sun", count: 2, issued: true }),
  ...copies({ itemId: "i-meal", dateId: "d-sun", count: 1, issued: false }),
  ...copies({ itemId: "i-meal", dateId: "d-mon", count: 2, issued: false }),
  ...copies({
    itemId: "i-backstage",
    dateId: "d-sun",
    count: 1,
    status: "PENDING",
  }),
];

const mealCopy = (args: {
  day: number;
  status?: AssignedItemStatus;
  issued?: boolean;
}): GroupableAssignedItem => {
  seq += 1;
  return {
    id: `mx-${seq}`,
    status: args.status ?? "APPROVED",
    createdAt: "2026-06-14T10:00:00.000Z",
    updatedAt: args.issued ? ISSUE.issuedAt : "2026-06-14T10:00:00.000Z",
    assignedByName: "Jules R.",
    deletedAt: null,
    issue: args.issued ? { ...ISSUE } : null,
    downloadable: null,
    item: {
      id: "i-meal",
      name: "Meal voucher",
      category: "Meal",
      description: "Catering deck",
      icon: "meal",
      color: "#00B86C",
    },
    eventDate: {
      id: `mx-d${args.day}`,
      name: `Jun ${args.day}`,
      startsAt: `2026-06-${pad(args.day)}T12:00:00.000Z`,
      endsAt: null,
    },
  };
};

/** Approved + pending Meal voucher across six dates — matches
 *  row-expanded-mixed-status.png ("1 pending review · 5 approved · 1 pending"). */
export const MOCK_TAB_MIXED_ITEMS: GroupableAssignedItem[] = [
  mealCopy({ day: 19, issued: true }),
  mealCopy({ day: 20, issued: true }),
  mealCopy({ day: 21, status: "PENDING" }),
  mealCopy({ day: 22, issued: true }),
  mealCopy({ day: 23 }),
  mealCopy({ day: 24, issued: true }),
];
