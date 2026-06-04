import type {
  Item,
  ItemAssignmentScope,
  ItemCategory,
  ItemQuantityLimitMode,
  Repositories,
} from "@runsheet/database";

type SeedItemFixture = {
  name: string;
  description: string;
  category: ItemCategory;
  color: string;
  icon: string;
  assignmentScope: ItemAssignmentScope;
  quantityLimitMode: ItemQuantityLimitMode;
  quantityLimit: number | null;
  status: "active" | "archived";
  dateScope:
    | "all_dates"
    | "show_dates"
    | "operational_dates"
    | "all_event_dates";
};

const DESIGN_ITEM_FIXTURES: readonly SeedItemFixture[] = [
  {
    name: "VIP Wristband",
    description:
      "Tier-1 wristband for VIP guests with access to backstage and lounges.",
    category: "access",
    color: "#8B5CF6",
    icon: "wristband",
    assignmentScope: "attendees",
    quantityLimitMode: "unlimited",
    quantityLimit: null,
    status: "active",
    dateScope: "all_dates",
  },
  {
    name: "Meal Voucher",
    description: "Daily meal entitlement for approved attendees and orders.",
    category: "voucher",
    color: "#D97706",
    icon: "meal",
    assignmentScope: "attendees_and_orders",
    quantityLimitMode: "per_date",
    quantityLimit: null,
    status: "active",
    dateScope: "show_dates",
  },
  {
    name: "Forklift",
    description: "Operational equipment assigned to order workflows.",
    category: "equipment",
    color: "#475567",
    icon: "forklift",
    assignmentScope: "orders",
    quantityLimitMode: "per_date",
    quantityLimit: null,
    status: "active",
    dateScope: "operational_dates",
  },
  {
    name: "Parking Pass",
    description: "Vehicle access pass for attendee and order assignments.",
    category: "logistics",
    color: "#1E5C7E",
    icon: "parking",
    assignmentScope: "attendees_and_orders",
    quantityLimitMode: "total",
    quantityLimit: 120,
    status: "active",
    // Date-specific (per show day) so the assign/edit flow exercises a
    // multi-date item alongside Meal Voucher and Day Crew Pass.
    dateScope: "show_dates",
  },
  {
    name: "Artist Merch Pack",
    description: "Merchandise pack reserved for artists and VIP guests.",
    category: "merch",
    color: "#9C2B49",
    icon: "tshirt",
    assignmentScope: "attendees",
    quantityLimitMode: "total",
    quantityLimit: 80,
    status: "active",
    dateScope: "all_dates",
  },
  {
    name: "Press Accreditation",
    description: "Media credential for approved press attendees.",
    category: "access",
    color: "#5347A8",
    icon: "press",
    assignmentScope: "attendees",
    quantityLimitMode: "total",
    quantityLimit: 40,
    status: "active",
    dateScope: "all_dates",
  },
  {
    name: "Day Crew Pass",
    description:
      "Per-day crew credential valid on every build and show day — exercises the many-date assigned-items list.",
    category: "access",
    color: "#5E6AD2",
    icon: "key",
    assignmentScope: "attendees",
    quantityLimitMode: "per_date",
    quantityLimit: null,
    status: "active",
    dateScope: "all_event_dates",
  },
  {
    name: "Drink Tokens",
    description: "Per-date drink token entitlement for attendees and orders.",
    category: "voucher",
    color: "#A8541C",
    icon: "drink",
    assignmentScope: "attendees_and_orders",
    quantityLimitMode: "per_date",
    quantityLimit: null,
    status: "active",
    dateScope: "show_dates",
  },
  {
    name: "Two-way Radio",
    description: "Operational radio pool for event staff.",
    category: "equipment",
    color: "#475567",
    icon: "radio",
    assignmentScope: "operational",
    quantityLimitMode: "total",
    quantityLimit: 24,
    status: "active",
    dateScope: "operational_dates",
  },
  {
    name: "Early-bird Drink Voucher",
    description: "Archived launch fixture retained for archived-list QA.",
    category: "voucher",
    color: "#8A8A90",
    icon: "voucher",
    assignmentScope: "attendees",
    quantityLimitMode: "total",
    quantityLimit: 50,
    status: "archived",
    dateScope: "show_dates",
  },
] as const;

export const seedAppItems = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    eventId: string;
    createdBy: string;
  },
): Promise<void> => {
  const eventDates = await repos.eventDates.listForEvent(args.eventId);
  const showDateIds = eventDates
    .filter((date) => date.isShowDay)
    .map((date) => date.id);
  const operationalDateIds = eventDates
    .filter((date) => !date.isShowDay)
    .slice(0, 3)
    .map((date) => date.id);
  const allDateIds = eventDates.map((date) => date.id);

  for (const fixture of DESIGN_ITEM_FIXTURES) {
    const item = await ensureSeedItem(repos, {
      workspaceId: args.workspaceId,
      eventId: args.eventId,
      createdBy: args.createdBy,
      fixture,
    });
    await repos.itemDates.replaceForItem({
      workspaceId: args.workspaceId,
      itemId: item.id,
      eventDateIds: dateIdsForScope(fixture.dateScope, {
        showDateIds,
        operationalDateIds,
        allDateIds,
      }),
    });
    await repos.itemGuestlists.replaceForItem({
      workspaceId: args.workspaceId,
      itemId: item.id,
      guestlistIds: [],
    });
  }
};

const ensureSeedItem = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    eventId: string;
    createdBy: string;
    fixture: SeedItemFixture;
  },
): Promise<Item> => {
  const existing = await repos.items.findByEventAndName({
    eventId: args.eventId,
    name: args.fixture.name,
  });
  const values = {
    name: args.fixture.name,
    description: args.fixture.description,
    category: args.fixture.category,
    appliesToMode:
      args.fixture.dateScope === "all_dates"
        ? ("not_date_specific" as const)
        : ("specific_dates" as const),
    assignmentScope: args.fixture.assignmentScope,
    quantityLimitMode: args.fixture.quantityLimitMode,
    quantityLimit: args.fixture.quantityLimit,
    color: args.fixture.color,
    icon: args.fixture.icon,
    updatedByUserId: args.createdBy,
  };

  const item = existing
    ? await repos.items.update(existing.id, values)
    : await repos.items.create({
        workspaceId: args.workspaceId,
        eventId: args.eventId,
        ...values,
        createdByUserId: args.createdBy,
      });

  if (args.fixture.status === "archived" && item.status === "active") {
    return repos.items.archive({
      id: item.id,
      updatedByUserId: args.createdBy,
    });
  }
  if (args.fixture.status === "active" && item.status === "archived") {
    return repos.items.restore({
      id: item.id,
      updatedByUserId: args.createdBy,
    });
  }
  return item;
};

const dateIdsForScope = (
  scope: SeedItemFixture["dateScope"],
  ids: {
    showDateIds: readonly string[];
    operationalDateIds: readonly string[];
    allDateIds: readonly string[];
  },
): readonly string[] => {
  if (scope === "show_dates") return ids.showDateIds;
  if (scope === "operational_dates") return ids.operationalDateIds;
  if (scope === "all_event_dates") return ids.allDateIds;
  return [];
};
