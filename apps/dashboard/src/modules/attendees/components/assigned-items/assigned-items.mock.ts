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
];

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
  return {
    id: found.id,
    name: found.label,
    startsAt: "2026-06-20T12:00:00.000Z",
    endsAt: "2026-06-20T23:00:00.000Z",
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
  }),
  ...copies({
    itemId: "i-meal",
    dateId: "d-sat",
    count: 2,
    issued: true,
    downloadable: true,
  }),
  ...copies({
    itemId: "i-meal",
    dateId: "d-sun",
    count: 2,
    issued: true,
    downloadable: true,
  }),
];

/** Overview preview dataset (5 rows, drops the Backstage row). */
export const MOCK_OVERVIEW_ITEMS: GroupableAssignedItem[] =
  MOCK_ASSIGNED_ITEMS.filter((copy) => copy.item.id !== "i-backstage");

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
export const MOCK_20_EVENT_DATES: EventDateOption[] = Array.from(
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
