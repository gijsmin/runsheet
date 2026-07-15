import { describe, expect, it, vi } from "vitest";
import type { AttendeeListRowModel } from "../attendee.types";
import { attendeeListRowPropsEqual } from "../lib/attendee-row-comparator";

const row: AttendeeListRowModel = {
  localId: "a-1",
  name: "Ada",
  displayId: "VIP-1",
  guestlistId: "gl-1",
  guestlistName: "VIP",
  guestlistColor: null,
  status: "APPROVED",
  checkedInAt: null,
  checkInPending: false,
  attendsSelectedDate: true,
  syncStatus: "synced",
  deletedRemotely: false,
};

describe("attendeeListRowPropsEqual", () => {
  it("ignores object identity but detects a rendered scalar change", () => {
    const onPress = vi.fn();
    const connected = true;
    const timezone = "Europe/Brussels";
    expect(
      attendeeListRowPropsEqual(
        { row, connected, timezone, onPress },
        { row: { ...row }, connected, timezone, onPress },
      ),
    ).toBe(true);
    expect(
      attendeeListRowPropsEqual(
        { row, connected, timezone, onPress },
        {
          row: { ...row, checkedInAt: "2026-07-12T07:05:00Z" },
          connected,
          timezone,
          onPress,
        },
      ),
    ).toBe(false);
    expect(
      attendeeListRowPropsEqual(
        { row, connected, timezone, onPress },
        {
          row: { ...row, attendsSelectedDate: false },
          connected,
          timezone,
          onPress,
        },
      ),
    ).toBe(false);
  });

  it("re-renders when connectivity flips, since that reveals the offline cloud", () => {
    const onPress = vi.fn();
    expect(
      attendeeListRowPropsEqual(
        { row, connected: true, timezone: "UTC", onPress },
        { row, connected: false, timezone: "UTC", onPress },
      ),
    ).toBe(false);
  });
});
