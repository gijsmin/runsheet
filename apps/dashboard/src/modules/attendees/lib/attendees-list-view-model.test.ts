import { describe, expect, it } from "vitest";
import type { AttendeeGroupCount } from "@/modules/attendees/api/use-attendees-list";
import {
  buildAttendeeGroupMeta,
  buildAttendeeRowState,
  getAttendeesVisibleCount,
  getSelectedGuestlistLabel,
} from "@/modules/attendees/lib/attendees-list-view-model";

describe("getSelectedGuestlistLabel", () => {
  it("returns the all-guestlists label for the all route segment", () => {
    expect(
      getSelectedGuestlistLabel({
        guestlistSlug: "all",
        guestlists: [{ id: "g_1", name: "VIP", slug: "vip" }],
        allGuestlistsLabel: "All guestlists",
      }),
    ).toBe("All guestlists");
  });

  it("returns the matching guestlist name or falls back to all guestlists", () => {
    const guestlists = [{ id: "g_1", name: "VIP", slug: "vip" }];

    expect(
      getSelectedGuestlistLabel({
        guestlistSlug: "vip",
        guestlists,
        allGuestlistsLabel: "All guestlists",
      }),
    ).toBe("VIP");
    expect(
      getSelectedGuestlistLabel({
        guestlistSlug: "missing",
        guestlists,
        allGuestlistsLabel: "All guestlists",
      }),
    ).toBe("All guestlists");
  });
});

describe("getAttendeesVisibleCount", () => {
  it("uses the server total when available and row count while unknown", () => {
    expect(getAttendeesVisibleCount({ totalCount: 42, rowCount: 8 })).toBe(42);
    expect(getAttendeesVisibleCount({ totalCount: null, rowCount: 8 })).toBe(8);
  });
});

describe("buildAttendeeGroupMeta", () => {
  it("builds count, tone, and circle status for a status group", () => {
    const groupCounts: AttendeeGroupCount[] = [
      { status: "APPROVED", count: 12 },
    ];

    expect(buildAttendeeGroupMeta(groupCounts, "APPROVED")).toEqual({
      count: 12,
      tone: "success",
      circleStatus: "approved",
    });
    expect(buildAttendeeGroupMeta(groupCounts, "PENDING")).toEqual({
      count: 0,
      tone: "warning",
      circleStatus: "pending",
    });
  });
});

describe("buildAttendeeRowState", () => {
  it("marks the selected row and exposes focus/aria props", () => {
    expect(
      buildAttendeeRowState({
        row: { displayId: "A-104", name: "Alex Doe" },
        selectedDisplayId: "A-104",
        openLabel: "Open A-104 Alex Doe",
      }),
    ).toEqual({
      selected: true,
      ariaCurrent: "true",
      ariaLabel: "Open A-104 Alex Doe",
      focusAttributeValue: "A-104",
    });
  });

  it("leaves aria-current unset for non-selected rows", () => {
    expect(
      buildAttendeeRowState({
        row: { displayId: "A-105", name: "Sam Doe" },
        selectedDisplayId: "A-104",
        openLabel: "Open A-105 Sam Doe",
      }).ariaCurrent,
    ).toBeUndefined();
  });
});
