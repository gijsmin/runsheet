import { describe, expect, it } from "vitest";
import type { AttendeeDetailRecord } from "@/modules/attendees/api/use-attendee-detail";
import type { FieldValue } from "@/modules/attendees/lib/attendee-form-model";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";
import { mapAttendeeDetailToViewModel } from "./attendee-detail-view-model";

// Uses the real `@runsheet/i18n` dictionary (en) so the mapper's translated
// labels (summary rows, custom-field display, relation labels) resolve to their
// user-facing English, matching what the page renders.

const field = (over: Partial<CustomFieldRecord>): CustomFieldRecord =>
  ({
    id: `f-${String(over.label)}`,
    label: "Field",
    type: "TEXT",
    required: false,
    sticky: false,
    sortOrder: 0,
    status: "ACTIVE",
    options: null,
    description: null,
    defaultValue: null,
    ...over,
  }) as unknown as CustomFieldRecord;

// The attendee's guestlist active fields (sorted) — drive the detail rows.
const ACTIVE_FIELDS: CustomFieldRecord[] = [
  field({ label: "Company", type: "TEXT", sticky: true, sortOrder: 1 }),
  field({
    label: "Tier",
    type: "SELECT",
    sticky: true,
    sortOrder: 2,
    options: [{ value: "vip", label: "VIP" }],
  }),
  field({
    label: "Zones",
    type: "MULTI_SELECT",
    sticky: false,
    sortOrder: 3,
    options: [
      { value: "a", label: "Stage" },
      { value: "b", label: "Backstage" },
    ],
  }),
  field({ label: "VIP?", type: "CHECKBOX", sticky: false, sortOrder: 4 }),
  field({ label: "Empty", type: "TEXT", sticky: false, sortOrder: 5 }),
];

const STORED_BY_ID = new Map<string, FieldValue>([
  ["f-Company", "Harder Agency"],
  ["f-Tier", "vip"],
  ["f-Zones", ["a", "b"]],
  ["f-VIP?", true],
  ["f-Empty", null],
]);

const RECORD = {
  id: "uuid-1",
  displayId: "CRW-12",
  displayNumber: 12,
  name: "Ada Lovelace",
  email: "ada@example.com",
  status: "PENDING",
  lifecycleStage: "PENDING",
  activeCheckIn: null,
  source: null,
  createdAt: "2026-06-10T09:00:00.000Z",
  updatedAt: "2026-06-12T14:32:00.000Z",
  event: { id: "ev-1" },
  // The attendee attends 2 of the event's 3 dates; both are show days.
  eventDates: [
    {
      id: "d1",
      name: "Day 1",
      startsAt: "2026-06-20T08:00:00.000Z",
      isShowDay: true,
    },
    {
      id: "d2",
      name: "Day 2",
      startsAt: "2026-06-21T08:00:00.000Z",
      isShowDay: true,
    },
  ],
  guestlist: {
    id: "gl-1",
    name: "Crew",
    slug: "crew",
    color: "#000000",
    codePrefix: "CRW",
    status: "ACTIVE",
  },
  customFieldValues: [],
  relatedAttendees: [
    {
      id: "r1",
      relationType: "Plus-one",
      attendee: {
        id: "uuid-2",
        displayId: "GST-3",
        displayNumber: 3,
        name: "Charles Babbage",
        email: null,
        status: "APPROVED",
        createdAt: "2026-06-09T09:00:00.000Z",
        guestlist: {
          id: "gl-2",
          name: "Guests",
          slug: "guests",
          color: "#fff",
          codePrefix: "GST",
        },
      },
    },
  ],
  remarks: [
    {
      id: "n1",
      body: "Bringing the full kit.",
      createdBy: {
        id: "u1",
        firstName: "Grace",
        lastName: "Hopper",
        email: "grace@example.com",
      },
      createdByTitle: null,
      createdAt: "2026-06-11T10:58:00.000Z",
      updatedAt: "2026-06-11T10:58:00.000Z",
    },
  ],
  assignedItems: [
    // Singleton, approved — one Parking pass scoped to Day 1.
    {
      id: "i1",
      status: "APPROVED",
      createdAt: "2026-06-10T10:00:00.000Z",
      updatedAt: "2026-06-10T10:00:00.000Z",
      createdBy: { id: "u1", firstName: "Grace", lastName: "Hopper" },
      item: {
        id: "it1",
        name: "Parking pass",
        description: null,
        category: "PARKING",
        color: "#2563eb",
        icon: "parking",
        status: "ACTIVE",
      },
      eventDate: {
        id: "d1",
        name: "Day 1",
        startsAt: "2026-06-20T08:00:00.000Z",
        endsAt: "2026-06-20T23:00:00.000Z",
        isShowDay: true,
      },
    },
    // Declined — excluded from grouped rows and counts.
    {
      id: "i2",
      status: "DECLINED",
      createdAt: "2026-06-10T10:00:00.000Z",
      updatedAt: "2026-06-10T10:00:00.000Z",
      createdBy: { id: "u1", firstName: "Grace", lastName: "Hopper" },
      item: {
        id: "it2",
        name: "Meal voucher",
        description: null,
        category: "VOUCHER",
        color: null,
        icon: null,
        status: "ACTIVE",
      },
      eventDate: null,
    },
    // Three Drink Tokens on Day 2 (2 approved + 1 pending) → one partial group.
    {
      id: "d2a",
      status: "APPROVED",
      createdAt: "2026-06-10T10:00:00.000Z",
      updatedAt: "2026-06-10T10:00:00.000Z",
      createdBy: { id: "u1", firstName: "Grace", lastName: "Hopper" },
      item: {
        id: "drink",
        name: "Drink Tokens",
        description: null,
        category: "VOUCHER",
        color: "#f59e0b",
        icon: "ticket",
        status: "ACTIVE",
      },
      eventDate: {
        id: "d2",
        name: "Day 2",
        startsAt: "2026-06-21T08:00:00.000Z",
        endsAt: "2026-06-21T23:00:00.000Z",
        isShowDay: true,
      },
    },
    {
      id: "d2b",
      status: "APPROVED",
      createdAt: "2026-06-10T10:00:00.000Z",
      updatedAt: "2026-06-10T10:00:00.000Z",
      createdBy: { id: "u1", firstName: "Grace", lastName: "Hopper" },
      item: {
        id: "drink",
        name: "Drink Tokens",
        description: null,
        category: "VOUCHER",
        color: "#f59e0b",
        icon: "ticket",
        status: "ACTIVE",
      },
      eventDate: {
        id: "d2",
        name: "Day 2",
        startsAt: "2026-06-21T08:00:00.000Z",
        endsAt: "2026-06-21T23:00:00.000Z",
        isShowDay: true,
      },
    },
    {
      id: "d2c",
      status: "PENDING",
      createdAt: "2026-06-10T10:00:00.000Z",
      updatedAt: "2026-06-10T10:00:00.000Z",
      createdBy: { id: "u1", firstName: "Grace", lastName: "Hopper" },
      item: {
        id: "drink",
        name: "Drink Tokens",
        description: null,
        category: "VOUCHER",
        color: "#f59e0b",
        icon: "ticket",
        status: "ACTIVE",
      },
      eventDate: {
        id: "d2",
        name: "Day 2",
        startsAt: "2026-06-21T08:00:00.000Z",
        endsAt: "2026-06-21T23:00:00.000Z",
        isShowDay: true,
      },
    },
    // Same Drink Tokens item on a DIFFERENT date → must stay a separate group.
    {
      id: "d1drink",
      status: "APPROVED",
      createdAt: "2026-06-10T10:00:00.000Z",
      updatedAt: "2026-06-10T10:00:00.000Z",
      createdBy: { id: "u1", firstName: "Grace", lastName: "Hopper" },
      item: {
        id: "drink",
        name: "Drink Tokens",
        description: null,
        category: "VOUCHER",
        color: "#f59e0b",
        icon: "ticket",
        status: "ACTIVE",
      },
      eventDate: {
        id: "d1",
        name: "Day 1",
        startsAt: "2026-06-20T08:00:00.000Z",
        endsAt: "2026-06-20T23:00:00.000Z",
        isShowDay: true,
      },
    },
    // Singleton credential, no date.
    {
      id: "v1",
      status: "APPROVED",
      createdAt: "2026-06-10T10:00:00.000Z",
      updatedAt: "2026-06-10T10:00:00.000Z",
      createdBy: { id: "u1", firstName: "Grace", lastName: "Hopper" },
      item: {
        id: "vip",
        name: "VIP Wristband",
        description: null,
        category: "ACCESS",
        color: "#7c3aed",
        icon: "wristband",
        status: "ACTIVE",
      },
      eventDate: null,
    },
  ],
} as unknown as AttendeeDetailRecord;

// The event has 3 dates (2 show days, 1 build-up) — the denominator for the
// "attending dates / show days" summary rows.
const EVENT_DATES = [
  { isShowDay: true },
  { isShowDay: true },
  { isShowDay: false },
];

const vm = mapAttendeeDetailToViewModel({
  record: RECORD,
  event: {
    name: "Northside Summer Festival",
    timezone: "UTC",
    dates: EVENT_DATES,
  },
  viewer: { firstName: "Gijs", lastName: "M", email: "gijs@example.com" },
  activeFields: ACTIVE_FIELDS,
  storedById: STORED_BY_ID,
});

describe("mapAttendeeDetailToViewModel", () => {
  it("maps the header from the real record", () => {
    expect(vm.attendee).toMatchObject({
      name: "Ada Lovelace",
      displayId: "CRW-12",
      email: "ada@example.com",
      status: "pending",
    });
    expect(vm.event.mark).toBe("N");
  });

  it("drives the header badge + status row from the derived lifecycle stage", () => {
    const record = {
      ...RECORD,
      status: "APPROVED",
      lifecycleStage: "CHECKED_IN",
    } as unknown as AttendeeDetailRecord;
    const result = mapAttendeeDetailToViewModel({
      record,
      event: { name: "N", timezone: "UTC", dates: EVENT_DATES },
      viewer: null,
      activeFields: [],
      storedById: STORED_BY_ID,
    });
    // Derived lifecycle (not the raw `status`) drives the badge tone + label.
    expect(result.attendee.status).toBe("checked-in");
    expect(result.attendee.statusLabel).toBe("Checked in");
    const statusRow = result.summary.find((row) => row.key === "Status");
    expect(statusRow).toMatchObject({
      value: "Checked in",
      status: "checked-in",
    });
  });

  it("hides the check-in row without checkin.view (fail-closed)", () => {
    const keys = vm.summary.map((row) => row.key);
    expect(keys).not.toContain("Check-in");
  });

  it("shows the check-in time and actor with checkin.view", () => {
    const record = {
      ...RECORD,
      lifecycleStage: "CHECKED_IN",
      activeCheckIn: {
        id: "chk-1",
        checkedInAt: "2026-06-21T10:30:00.000Z",
        checkedInBy: { id: "u9", firstName: "Mara", lastName: "Klein" },
        eventDate: null,
      },
    } as unknown as AttendeeDetailRecord;
    const result = mapAttendeeDetailToViewModel({
      record,
      event: { name: "N", timezone: "UTC", dates: EVENT_DATES },
      viewer: null,
      activeFields: [],
      storedById: STORED_BY_ID,
      canViewCheckIn: true,
    });
    const byKey = Object.fromEntries(
      result.summary.map((row) => [row.key, row.value]),
    );
    expect(byKey["Check-in"]).toBe("Jun 21, 10:30 · Mara Klein");
  });

  it("shows 'Not checked in' when checkin.view but no active check-in", () => {
    const result = mapAttendeeDetailToViewModel({
      record: RECORD,
      event: { name: "N", timezone: "UTC", dates: EVENT_DATES },
      viewer: null,
      activeFields: [],
      storedById: STORED_BY_ID,
      canViewCheckIn: true,
    });
    const byKey = Object.fromEntries(
      result.summary.map((row) => [row.key, row.value]),
    );
    expect(byKey["Check-in"]).toBe("Not checked in");
  });

  it("builds detail rows from all sticky/non-sticky active fields, incl. empty", () => {
    expect(vm.details).toEqual([
      { key: "Company", value: "Harder Agency", fieldId: "f-Company" },
      { key: "Tier", value: "VIP", fieldId: "f-Tier" },
    ]);
    expect(vm.detailsOverflow).toEqual([
      { key: "Zones", value: "Stage, Backstage", fieldId: "f-Zones" },
      { key: "VIP?", value: "Yes", fieldId: "f-VIP?" },
      // Empty fields are still shown (editable in the app) → "—" in read display.
      { key: "Empty", value: "—", fieldId: "f-Empty" },
    ]);
  });

  it("formats summary dates and consistent counts", () => {
    const byKey = Object.fromEntries(
      vm.summary.map((row) => [row.key, row.value]),
    );
    expect(byKey.List).toBe("Crew");
    expect(byKey.Submitted).toBe("Jun 10");
    expect(byKey["Last updated"]).toBe("Jun 12, 14:32");
    // "N items · M units": 3 distinct active types (parking, drink, VIP — the
    // declined Meal voucher is excluded) across 6 active copies.
    expect(byKey["Assigned items"]).toBe("3 items · 6 units");
    expect(byKey.Remarks).toBe("1");
    // Attendee-date rows: attends 2 of 3 dates, 2 of 2 show days.
    expect(byKey["Attending dates"]).toBe("2 of 3");
    expect(byKey["Show days"]).toBe("2 of 2");
  });

  it("derives the header dates meta from attending vs event dates", () => {
    expect(vm.attendee.datesSummaryLabel).toBe("2 dates · 2 show days");
  });

  it("omits attendee-date summary rows + header meta for single-date events", () => {
    const result = mapAttendeeDetailToViewModel({
      record: RECORD,
      event: {
        name: "Northside Summer Festival",
        timezone: "UTC",
        dates: [{ isShowDay: false }],
      },
      viewer: { firstName: "Gijs", lastName: "M", email: "gijs@example.com" },
      activeFields: ACTIVE_FIELDS,
      storedById: STORED_BY_ID,
    });
    const keys = result.summary.map((row) => row.key);
    expect(keys).not.toContain("Attending dates");
    expect(keys).not.toContain("Show days");
    expect(result.attendee.datesSummaryLabel).toBeUndefined();
  });

  it("advances 'Last updated' to a newer activity timestamp", () => {
    // The record's own updatedAt is Jun 12, 14:32; a more recent item/remark
    // change (recorded only in the feed) must move the displayed value.
    const result = mapAttendeeDetailToViewModel({
      record: RECORD,
      event: {
        name: "Northside Summer Festival",
        timezone: "UTC",
        dates: EVENT_DATES,
      },
      viewer: { firstName: "Gijs", lastName: "M", email: "gijs@example.com" },
      activeFields: ACTIVE_FIELDS,
      storedById: STORED_BY_ID,
      latestActivityAt: "2026-06-12T17:26:00.000Z",
    });
    const byKey = Object.fromEntries(
      result.summary.map((row) => [row.key, row.value]),
    );
    expect(byKey["Last updated"]).toBe("Jun 12, 17:26");
  });

  it("keeps the record's updatedAt when activity is older", () => {
    const result = mapAttendeeDetailToViewModel({
      record: RECORD,
      event: {
        name: "Northside Summer Festival",
        timezone: "UTC",
        dates: EVENT_DATES,
      },
      viewer: { firstName: "Gijs", lastName: "M", email: "gijs@example.com" },
      activeFields: ACTIVE_FIELDS,
      storedById: STORED_BY_ID,
      latestActivityAt: "2026-06-10T08:00:00.000Z",
    });
    const byKey = Object.fromEntries(
      result.summary.map((row) => [row.key, row.value]),
    );
    expect(byKey["Last updated"]).toBe("Jun 12, 14:32");
  });

  it("maps related attendees with mutation target + relation + meta", () => {
    expect(vm.related).toHaveLength(1);
    expect(vm.related[0]).toMatchObject({
      // The related attendee UUID is the add/remove mutation target.
      attendeeId: "uuid-2",
      name: "Charles Babbage",
      // Unknown relation strings fall back verbatim with no editable key.
      relation: "Plus-one",
      relationType: null,
    });
    expect(vm.related[0]?.meta[0]).toBe("Guests");
  });

  it("humanizes a known relation type key and keeps it for editing", () => {
    const record = {
      ...RECORD,
      relatedAttendees: [
        { ...RECORD.relatedAttendees[0], relationType: "plus_one" },
      ],
    } as unknown as AttendeeDetailRecord;
    const result = mapAttendeeDetailToViewModel({
      record,
      event: {
        name: "Northside Summer Festival",
        timezone: "UTC",
        dates: EVENT_DATES,
      },
      viewer: { firstName: "Gijs", lastName: "M", email: "gijs@example.com" },
      activeFields: ACTIVE_FIELDS,
      storedById: STORED_BY_ID,
    });
    expect(result.related[0]).toMatchObject({
      relationType: "plus_one",
      // Known relation key → humanized to its i18n label, kept editable.
      relation: "Plus-one",
    });
  });

  it("maps remarks (author, initials, body, avatar seed) — unedited, no role", () => {
    expect(vm.remarks).toHaveLength(1);
    expect(vm.remarks[0]).toMatchObject({
      author: "Grace Hopper",
      initials: "GH",
      body: "Bringing the full kit.",
      // Avatar seed is the author's user id; unedited remark (updatedAt = createdAt).
      seed: "u1",
      edited: false,
    });
    // No workspace title on this remark → role omitted.
    expect(vm.remarks[0]?.role).toBeUndefined();
  });

  it("maps a remark's role (createdByTitle) + edited flag (updatedAt ≠ createdAt)", () => {
    const record = {
      ...RECORD,
      remarks: [
        {
          ...RECORD.remarks[0],
          createdByTitle: "Production",
          createdAt: "2026-06-11T10:58:00.000Z",
          updatedAt: "2026-06-12T09:00:00.000Z",
        },
      ],
    } as unknown as AttendeeDetailRecord;
    const result = mapAttendeeDetailToViewModel({
      record,
      event: {
        name: "Northside Summer Festival",
        timezone: "UTC",
        dates: EVENT_DATES,
      },
      viewer: { firstName: "Gijs", lastName: "M", email: "gijs@example.com" },
      activeFields: ACTIVE_FIELDS,
      storedById: STORED_BY_ID,
    });
    expect(result.remarks[0]).toMatchObject({
      role: "Production",
      edited: true,
    });
  });

  it("groups active items into item-first parents with date allocations, excluding declined/revoked", () => {
    // 3 parent groups: VIP (no date), Parking pass (Day 1), Drink Tokens
    // (Day 1 + Day 2). The declined Meal voucher is excluded entirely.
    expect(vm.assignedItems).toHaveLength(3);
    expect(vm.assignedItems.map((group) => group.name)).not.toContain(
      "Meal voucher",
    );

    const parking = vm.assignedItems.find((group) => group.itemId === "it1");
    expect(parking).toMatchObject({
      name: "Parking pass",
      category: "PARKING",
      icon: "parking",
      color: "#2563eb",
      status: "approved",
      totalCount: 1,
    });
    expect(parking?.allocations).toHaveLength(1);
    expect(parking?.allocations[0]).toMatchObject({
      eventDateId: "d1",
      eventDateLabel: "Day 1",
      count: 1,
    });

    // Drink Tokens is ONE parent group with two date allocations.
    const drink = vm.assignedItems.find((group) => group.itemId === "drink");
    expect(drink).toMatchObject({
      name: "Drink Tokens",
      totalCount: 4,
      approvedCount: 3,
      pendingCount: 1,
      status: "pending",
    });
    expect(drink?.allocations).toHaveLength(2);
    expect(
      drink?.allocations.find((a) => a.eventDateId === "d1"),
    ).toMatchObject({
      count: 1,
      approvedCount: 1,
      pendingCount: 0,
    });
    expect(
      drink?.allocations.find((a) => a.eventDateId === "d2"),
    ).toMatchObject({
      count: 3,
      approvedCount: 2,
      pendingCount: 1,
    });
  });

  it("exposes the active assigned total + summary breakdown", () => {
    expect(vm.assignedItemsTotal).toBe(6);
    expect(vm.assignedItemsSummary).toEqual({
      items: 3,
      total: 6,
      approved: 5,
      pending: 1,
      // No assigned item carries `issuedAt` in this fixture → all approved are issuable.
      issued: 0,
      issuable: 5,
    });
  });

  it("leaves history empty (injected by the page-model hook)", () => {
    expect(vm.history).toEqual([]);
  });
});
