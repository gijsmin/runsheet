import { describe, expect, it, vi } from "vitest";
import type { AttendeeDetailRecord } from "@/modules/attendees/api/use-attendee-detail";
import { mapAttendeeDetailToViewModel } from "./attendee-detail-view-model";

// Deterministic, init-free i18n: statusLabel returns the key.
vi.mock("@runsheet/i18n", () => ({ translate: (key: string) => key }));

const field = (over: Record<string, unknown>) => ({
  id: `f-${String(over.label)}`,
  label: "Field",
  type: "TEXT",
  sticky: false,
  sortOrder: 0,
  status: "ACTIVE",
  options: null,
  ...over,
});

const RECORD = {
  id: "uuid-1",
  displayId: "CRW-12",
  displayNumber: 12,
  name: "Ada Lovelace",
  email: "ada@example.com",
  status: "PENDING",
  source: null,
  createdAt: "2026-06-10T09:00:00.000Z",
  updatedAt: "2026-06-12T14:32:00.000Z",
  event: { id: "ev-1" },
  guestlist: {
    id: "gl-1",
    name: "Crew",
    slug: "crew",
    color: "#000000",
    codePrefix: "CRW",
    status: "ACTIVE",
  },
  customFieldValues: [
    {
      id: "v1",
      value: "Harder Agency",
      customField: field({
        label: "Company",
        type: "TEXT",
        sticky: true,
        sortOrder: 1,
      }),
    },
    {
      id: "v2",
      value: "vip",
      customField: field({
        label: "Tier",
        type: "SELECT",
        sticky: true,
        sortOrder: 2,
        options: [{ value: "vip", label: "VIP" }],
      }),
    },
    {
      id: "v3",
      value: ["a", "b"],
      customField: field({
        label: "Zones",
        type: "MULTI_SELECT",
        sticky: false,
        sortOrder: 3,
        options: [
          { value: "a", label: "Stage" },
          { value: "b", label: "Backstage" },
        ],
      }),
    },
    {
      id: "v4",
      value: true,
      customField: field({
        label: "VIP?",
        type: "CHECKBOX",
        sticky: false,
        sortOrder: 4,
      }),
    },
    {
      id: "v5",
      value: null,
      customField: field({
        label: "Empty",
        type: "TEXT",
        sticky: false,
        sortOrder: 5,
      }),
    },
    {
      id: "v6",
      value: "hidden",
      customField: field({
        label: "Archived",
        type: "TEXT",
        sticky: true,
        sortOrder: 0,
        status: "ARCHIVED",
      }),
    },
  ],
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
        category: "LOGISTICS",
        color: null,
        icon: null,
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
  ],
} as unknown as AttendeeDetailRecord;

const vm = mapAttendeeDetailToViewModel({
  record: RECORD,
  event: { name: "Northside Summer Festival", timezone: "UTC" },
  viewer: { firstName: "Gijs", lastName: "M", email: "gijs@example.com" },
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

  it("splits active custom fields into sticky details + overflow, in order", () => {
    expect(vm.details).toEqual([
      { key: "Company", value: "Harder Agency" },
      { key: "Tier", value: "VIP" },
    ]);
    expect(vm.detailsOverflow).toEqual([
      { key: "Zones", value: "Stage, Backstage" },
      { key: "VIP?", value: "Yes" },
      { key: "Empty", value: "—" },
    ]);
  });

  it("formats summary dates and consistent counts", () => {
    const byKey = Object.fromEntries(
      vm.summary.map((row) => [row.key, row.value]),
    );
    expect(byKey.List).toBe("Crew");
    expect(byKey.Submitted).toBe("Jun 10");
    expect(byKey["Last updated"]).toBe("Jun 12, 14:32");
    // Counts match the displayed (active) assigned items + notes.
    expect(byKey["Assigned items"]).toBe("1");
    expect(byKey.Notes).toBe("1");
  });

  it("maps related attendees with relation + meta", () => {
    expect(vm.related).toHaveLength(1);
    expect(vm.related[0]).toMatchObject({
      name: "Charles Babbage",
      relation: "Plus-one",
    });
    expect(vm.related[0]?.meta[0]).toBe("Guests");
  });

  it("maps notes (author, initials, body)", () => {
    expect(vm.notes).toHaveLength(1);
    expect(vm.notes[0]).toMatchObject({
      author: "Grace Hopper",
      initials: "GH",
      body: "Bringing the full kit.",
    });
  });

  it("keeps only active assigned items and maps the category", () => {
    expect(vm.assignedItems).toHaveLength(1);
    expect(vm.assignedItems[0]).toMatchObject({
      name: "Parking pass",
      category: "vehicle",
      icon: "ic-car",
      status: "approved",
    });
    expect(vm.assignedItems[0]?.meta).toContain("Day 1");
  });

  it("leaves history empty (activity mapping is a follow-up)", () => {
    expect(vm.history).toEqual([]);
  });
});
