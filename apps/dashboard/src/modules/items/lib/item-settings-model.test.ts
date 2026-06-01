import { describe, expect, it } from "vitest";
import {
  draftFromItem,
  draftToCreateInput,
  draftToUpdateInput,
  emptyItemDraft,
  filterItemsForSettings,
  getItemDisplayMetadata,
  type ItemSettingsRecord,
} from "@/modules/items/lib/item-settings-model";

const vipItem: ItemSettingsRecord = {
  id: "item-vip",
  name: "VIP Wristband",
  description: "Tier-1 wristband",
  category: "ACCESS",
  appliesToMode: "NOT_DATE_SPECIFIC",
  assignmentScope: "ATTENDEES",
  quantityLimitMode: "UNLIMITED",
  quantityLimit: null,
  color: "#8B5CF6",
  icon: "wristband",
  status: "ACTIVE",
  sortOrder: 0,
  dates: [],
  targetGuestlists: [],
};

const forkliftItem: ItemSettingsRecord = {
  id: "item-forklift",
  name: "Forklift",
  description: null,
  category: "EQUIPMENT",
  appliesToMode: "SPECIFIC_DATES",
  assignmentScope: "ORDERS",
  quantityLimitMode: "PER_DATE",
  quantityLimit: null,
  color: "#475567",
  icon: "forklift",
  status: "ARCHIVED",
  sortOrder: 1,
  dates: [{ id: "date-1", name: "Load-in" }],
  targetGuestlists: [],
};

const targetedItem: ItemSettingsRecord = {
  id: "item-targeted",
  name: "VIP only",
  description: null,
  category: "ACCESS",
  appliesToMode: "SPECIFIC_DATES",
  assignmentScope: "ATTENDEES_AND_ORDERS",
  quantityLimitMode: "TOTAL",
  quantityLimit: 50,
  color: "#5E6AD2",
  icon: "wristband",
  status: "ACTIVE",
  sortOrder: 2,
  dates: [
    { id: "date-1", name: "Fri" },
    { id: "date-2", name: "Sat" },
  ],
  targetGuestlists: [
    { id: "gl-vip", name: "VIP Guests" },
    { id: "gl-press", name: "Press" },
  ],
};

const perDateItem: ItemSettingsRecord = {
  id: "item-per-date",
  name: "Per-date access",
  description: null,
  category: "ACCESS",
  appliesToMode: "SPECIFIC_DATES",
  assignmentScope: "ATTENDEES",
  quantityLimitMode: "PER_DATE",
  quantityLimit: null,
  color: "#5E6AD2",
  icon: "wristband",
  status: "ACTIVE",
  sortOrder: 3,
  dates: [
    { id: "date-1", name: "Fri" },
    { id: "date-2", name: "Sat" },
  ],
  targetGuestlists: [],
  dateLimits: [
    { eventDate: { id: "date-1" }, limit: 50 },
    { eventDate: { id: "date-2" }, limit: 75 },
  ],
};

describe("item settings model", () => {
  it("filters by status and searchable item metadata", () => {
    const items = [vipItem, forkliftItem];

    expect(filterItemsForSettings(items, "active", "")).toEqual([vipItem]);
    expect(filterItemsForSettings(items, "archived", "")).toEqual([
      forkliftItem,
    ]);
    expect(filterItemsForSettings(items, "all", "equipment")).toEqual([
      forkliftItem,
    ]);
    expect(filterItemsForSettings(items, "all", "wristband")).toEqual([
      vipItem,
    ]);
  });

  it("shapes create/update payloads from an item draft", () => {
    expect(
      draftToCreateInput({
        ...emptyItemDraft(),
        name: "  New pass  ",
        description: "  Staff visible  ",
        assignableToAttendees: true,
        quantityLimitMode: "TOTAL",
        quantityLimit: 80,
      }),
    ).toMatchObject({
      name: "New pass",
      description: "Staff visible",
      category: "ACCESS",
      appliesToMode: "NOT_DATE_SPECIFIC",
      assignmentScope: "ATTENDEES",
      quantityLimitMode: "TOTAL",
      quantityLimit: 80,
      eventDateIds: [],
      guestlistIds: [],
    });
  });

  it("update payload mirrors the create payload (junction-driven scope)", () => {
    const draft = draftFromItem(targetedItem);
    expect(draftToUpdateInput({ ...draft, name: "  Renamed  " })).toEqual({
      name: "Renamed",
      description: null,
      category: "ACCESS",
      color: "#5E6AD2",
      icon: "wristband",
      appliesToMode: "SPECIFIC_DATES",
      assignmentScope: "ATTENDEES_AND_ORDERS",
      quantityLimitMode: "TOTAL",
      quantityLimit: 50,
      eventDateIds: ["date-1", "date-2"],
      guestlistIds: ["gl-vip", "gl-press"],
    });
  });

  it("drops stale numeric limits when the draft mode is UNLIMITED", () => {
    expect(
      draftToCreateInput({
        ...emptyItemDraft(),
        name: "Backstage pass",
        assignableToAttendees: true,
        quantityLimitMode: "UNLIMITED",
        quantityLimit: 50,
      }),
    ).toMatchObject({
      quantityLimitMode: "UNLIMITED",
      quantityLimit: null,
    });
  });

  it("derives display metadata for headers and list rows", () => {
    expect(getItemDisplayMetadata(vipItem)).toEqual({
      assignmentKey: "ATTENDEES",
      availabilityKind: "all_dates",
      availabilityCount: 0,
      availabilityName: null,
      quantityMode: "UNLIMITED",
      quantityLimit: null,
    });
    expect(getItemDisplayMetadata(forkliftItem)).toMatchObject({
      assignmentKey: "ORDERS",
      availabilityKind: "specific_dates",
      availabilityCount: 1,
      availabilityName: "Load-in",
      quantityMode: "PER_DATE",
    });
  });
});

describe("draftFromItem — junction-driven UI state", () => {
  it("maps empty dates to dateScope='all' with no selected ids", () => {
    const draft = draftFromItem(vipItem);
    expect(draft.dateScope).toBe("all");
    expect(draft.selectedDateIds).toEqual([]);
  });

  it("maps populated dates to dateScope='selected' with the ids", () => {
    const draft = draftFromItem(targetedItem);
    expect(draft.dateScope).toBe("selected");
    expect(draft.selectedDateIds).toEqual(["date-1", "date-2"]);
  });

  it("maps empty targetGuestlists to guestlistScope='all' with no selected ids", () => {
    const draft = draftFromItem(vipItem);
    expect(draft.guestlistScope).toBe("all");
    expect(draft.selectedGuestlistIds).toEqual([]);
  });

  it("maps populated targetGuestlists to guestlistScope='selected' with the ids", () => {
    const draft = draftFromItem(targetedItem);
    expect(draft.guestlistScope).toBe("selected");
    expect(draft.selectedGuestlistIds).toEqual(["gl-vip", "gl-press"]);
  });

  it("derives the assignment booleans from the API enum", () => {
    expect(draftFromItem(vipItem)).toMatchObject({
      assignmentScope: "ATTENDEES",
      assignableToAttendees: true,
      assignableToOrders: false,
    });
    expect(draftFromItem(forkliftItem)).toMatchObject({
      assignmentScope: "ORDERS",
      assignableToAttendees: false,
      assignableToOrders: true,
    });
    expect(draftFromItem(targetedItem)).toMatchObject({
      assignmentScope: "ATTENDEES_AND_ORDERS",
      assignableToAttendees: true,
      assignableToOrders: true,
    });
  });

  it("maps OPERATIONAL to both flags off", () => {
    const operational: ItemSettingsRecord = {
      ...vipItem,
      id: "op",
      assignmentScope: "OPERATIONAL",
    };
    expect(draftFromItem(operational)).toMatchObject({
      assignmentScope: "OPERATIONAL",
      assignableToAttendees: false,
      assignableToOrders: false,
    });
  });
});

describe("draftToCreateInput — junction-driven payload", () => {
  it("emits [] + NOT_DATE_SPECIFIC for dateScope='all'", () => {
    expect(
      draftToCreateInput({
        ...emptyItemDraft(),
        name: "All-dates item",
        assignableToAttendees: true,
        dateScope: "all",
        selectedDateIds: ["stale-id"],
      }),
    ).toMatchObject({
      eventDateIds: [],
      appliesToMode: "NOT_DATE_SPECIFIC",
    });
  });

  it("emits selected ids + SPECIFIC_DATES for dateScope='selected'", () => {
    expect(
      draftToCreateInput({
        ...emptyItemDraft(),
        name: "Two-date item",
        assignableToAttendees: true,
        dateScope: "selected",
        selectedDateIds: ["d1", "d2"],
      }),
    ).toMatchObject({
      eventDateIds: ["d1", "d2"],
      appliesToMode: "SPECIFIC_DATES",
    });
  });

  it("emits guestlistIds:[] when attendees=false regardless of guestlist UI state", () => {
    expect(
      draftToCreateInput({
        ...emptyItemDraft(),
        name: "Operational only",
        assignableToAttendees: false,
        guestlistScope: "selected",
        selectedGuestlistIds: ["gl-1", "gl-2"],
      }),
    ).toMatchObject({
      assignmentScope: "OPERATIONAL",
      guestlistIds: [],
    });
  });

  it("emits guestlistIds:[] when guestlistScope='all' and attendees=true", () => {
    expect(
      draftToCreateInput({
        ...emptyItemDraft(),
        name: "All-guestlists",
        assignableToAttendees: true,
        guestlistScope: "all",
        selectedGuestlistIds: ["stale"],
      }),
    ).toMatchObject({
      assignmentScope: "ATTENDEES",
      guestlistIds: [],
    });
  });

  it("emits the selected guestlist ids when 'selected' and attendees=true", () => {
    expect(
      draftToCreateInput({
        ...emptyItemDraft(),
        name: "Selected-guestlists",
        assignableToAttendees: true,
        guestlistScope: "selected",
        selectedGuestlistIds: ["gl-a", "gl-b"],
      }),
    ).toMatchObject({
      assignmentScope: "ATTENDEES",
      guestlistIds: ["gl-a", "gl-b"],
    });
  });

  it("emits ATTENDEES_AND_ORDERS when both flags are on", () => {
    expect(
      draftToCreateInput({
        ...emptyItemDraft(),
        name: "Both",
        assignableToAttendees: true,
        assignableToOrders: true,
      }),
    ).toMatchObject({
      assignmentScope: "ATTENDEES_AND_ORDERS",
    });
  });
});

describe("draftFromItem — per-date limits", () => {
  it("maps item.dateLimits to perDateLimits", () => {
    const draft = draftFromItem(perDateItem);
    expect(draft.perDateLimits).toEqual([
      { eventDateId: "date-1", limit: 50 },
      { eventDateId: "date-2", limit: 75 },
    ]);
  });

  it("drops dateLimits with limit <= 0 on load", () => {
    const draft = draftFromItem({
      ...perDateItem,
      dateLimits: [
        { eventDate: { id: "date-1" }, limit: 50 },
        { eventDate: { id: "date-2" }, limit: 0 },
      ],
    });
    expect(draft.perDateLimits).toEqual([{ eventDateId: "date-1", limit: 50 }]);
  });

  it("defaults to an empty perDateLimits array when item.dateLimits is missing", () => {
    expect(draftFromItem(vipItem).perDateLimits).toEqual([]);
  });
});

describe("draftToCreateInput / draftToUpdateInput — per-date limits", () => {
  it("omits perDateLimits entirely when mode is not PER_DATE", () => {
    const create = draftToCreateInput({
      ...emptyItemDraft(),
      name: "Total mode",
      assignableToAttendees: true,
      quantityLimitMode: "TOTAL",
      quantityLimit: 10,
      perDateLimits: [{ eventDateId: "date-1", limit: 5 }],
    });
    expect(create).not.toHaveProperty("perDateLimits");
  });

  it("emits perDateLimits as an empty array when mode is PER_DATE with no entries", () => {
    expect(
      draftToCreateInput({
        ...emptyItemDraft(),
        name: "Per-date draft",
        assignableToAttendees: true,
        quantityLimitMode: "PER_DATE",
        dateScope: "all",
        perDateLimits: [],
      }),
    ).toMatchObject({ perDateLimits: [] });
  });

  it("forwards perDateLimits when mode is PER_DATE on all-dates scope", () => {
    expect(
      draftToCreateInput({
        ...emptyItemDraft(),
        name: "Per-date",
        assignableToAttendees: true,
        quantityLimitMode: "PER_DATE",
        dateScope: "all",
        perDateLimits: [
          { eventDateId: "date-1", limit: 5 },
          { eventDateId: "date-2", limit: 3 },
        ],
      }),
    ).toMatchObject({
      perDateLimits: [
        { eventDateId: "date-1", limit: 5 },
        { eventDateId: "date-2", limit: 3 },
      ],
    });
  });

  it("drops perDateLimit rows whose limit is <= 0 on submit", () => {
    expect(
      draftToCreateInput({
        ...emptyItemDraft(),
        name: "Per-date",
        assignableToAttendees: true,
        quantityLimitMode: "PER_DATE",
        dateScope: "all",
        perDateLimits: [
          { eventDateId: "date-1", limit: 5 },
          { eventDateId: "date-2", limit: 0 },
          { eventDateId: "date-3", limit: -1 },
        ],
      }),
    ).toMatchObject({
      perDateLimits: [{ eventDateId: "date-1", limit: 5 }],
    });
  });

  it("drops perDateLimit rows for dates not in the selected scope", () => {
    expect(
      draftToCreateInput({
        ...emptyItemDraft(),
        name: "Per-date",
        assignableToAttendees: true,
        quantityLimitMode: "PER_DATE",
        dateScope: "selected",
        selectedDateIds: ["date-1"],
        perDateLimits: [
          { eventDateId: "date-1", limit: 5 },
          { eventDateId: "date-2", limit: 3 },
        ],
      }),
    ).toMatchObject({
      eventDateIds: ["date-1"],
      perDateLimits: [{ eventDateId: "date-1", limit: 5 }],
    });
  });

  it("update payload forwards perDateLimits identically", () => {
    expect(
      draftToUpdateInput({
        ...emptyItemDraft(),
        name: "Per-date update",
        assignableToAttendees: true,
        quantityLimitMode: "PER_DATE",
        dateScope: "all",
        perDateLimits: [{ eventDateId: "date-1", limit: 8 }],
      }),
    ).toMatchObject({
      perDateLimits: [{ eventDateId: "date-1", limit: 8 }],
    });
  });
});
