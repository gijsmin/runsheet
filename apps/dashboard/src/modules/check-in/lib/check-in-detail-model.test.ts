import { describe, expect, it } from "vitest";
import type { AttendeeDetailRecord } from "@/modules/attendees/api/use-attendee-detail";
import { buildCheckInDetailData } from "./check-in-detail-model";
import type { CheckInRowView } from "./types";

const record = {
  id: "attendee_1",
  name: "Ada Lovelace",
  displayId: "GST-001",
  email: "ada@example.com",
  status: "APPROVED",
  guestlist: {
    id: "guestlist_1",
    name: "Guests",
    slug: "guests",
    color: "#5E6AD2",
  },
  eventDates: [
    { id: "date_1", name: "Day 1", startsAt: "2026-03-01T10:00:00.000Z" },
  ],
  checkIns: [
    {
      checkedInAt: "2026-03-01T12:00:00.000Z",
      eventDate: { id: "date_1" },
    },
  ],
  assignedItems: [],
  remarks: [
    {
      id: "remark_1",
      body: "Arrived early",
      createdAt: "2026-03-01T11:00:00.000Z",
      createdByTitle: "Ops",
      createdBy: { firstName: "Grace", lastName: "Hopper" },
    },
  ],
  relatedAttendees: [
    {
      attendee: {
        id: "attendee_2",
        name: "Alan Turing",
        displayId: "GST-002",
        guestlist: { name: "Guests" },
      },
    },
  ],
  customFieldValues: [
    { customField: { label: "Diet" }, value: ["vegan", "nut-free"] },
  ],
} as unknown as AttendeeDetailRecord;

const relatedRow = {
  id: "attendee_2",
  displayId: "GST-002",
  name: "Alan Turing",
  guestlistName: "Guests",
  guestlistColor: "#5E6AD2",
  status: "APPROVED",
  checkedIn: true,
  checkedInAt: "2026-03-01T12:30:00.000Z",
  attendingActiveDate: true,
  muted: false,
  items: { assigned: 0, issued: 0, issuable: 0 },
  remarkCount: 0,
} satisfies CheckInRowView;

describe("buildCheckInDetailData", () => {
  it("maps attendee detail data for the active check-in date", () => {
    const data = buildCheckInDetailData({
      record,
      event: {
        timezone: "UTC",
        dates: [
          {
            id: "date_1",
            name: "Day 1",
            startsAt: "2026-03-01T10:00:00.000Z",
            isShowDay: true,
          },
          {
            id: "date_2",
            name: "Day 2",
            startsAt: "2026-03-02T10:00:00.000Z",
            isShowDay: true,
          },
        ],
      },
      single: false,
      activeDateId: "date_1",
      activeDateLabel: "Day 1",
      rowsById: new Map([["attendee_2", relatedRow]]),
      permissions: { canApprove: true, canIssueItems: true },
      eligibleItems: [],
      labels: {
        email: "Email",
        guestlist: "List",
        dates: "Dates",
        checkboxYes: "Yes",
      },
    });

    expect(data.attendee).toMatchObject({
      id: "attendee_1",
      name: "Ada Lovelace",
      status: "APPROVED",
    });
    expect(data.detail.checkedIn).toBe(true);
    expect(data.dateCards).toHaveLength(2);
    expect(data.dateCards[0]).toMatchObject({
      id: "date_1",
      attending: true,
      checkedInAt: "2026-03-01T12:00:00.000Z",
      isActive: true,
    });
    expect(data.related[0]).toMatchObject({
      id: "attendee_2",
      checkedIn: true,
      checkedInAt: "2026-03-01T12:30:00.000Z",
    });
    expect(data.remarks[0]).toMatchObject({
      author: "Grace Hopper",
      role: "Ops",
      body: "Arrived early",
    });
    expect(data.info.fields.map((field) => field.label)).toEqual([
      "Email",
      "List",
      "Dates",
    ]);
    expect(data.info.overflowFields).toEqual([
      { label: "Diet", value: "vegan, nut-free" },
    ]);
  });
});
