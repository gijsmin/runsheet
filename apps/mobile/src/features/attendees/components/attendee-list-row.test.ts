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
  checkedIn: false,
  remarkCount: 0,
  assignedCount: 0,
  issuedCount: 0,
  syncStatus: "synced",
  deletedRemotely: false,
};

describe("attendeeListRowPropsEqual", () => {
  it("ignores object identity but detects a rendered scalar change", () => {
    const onPress = vi.fn();
    const connected = true;
    expect(
      attendeeListRowPropsEqual(
        { row, connected, onPress },
        { row: { ...row }, connected, onPress },
      ),
    ).toBe(true);
    expect(
      attendeeListRowPropsEqual(
        { row, connected, onPress },
        { row: { ...row, checkedIn: true }, connected, onPress },
      ),
    ).toBe(false);
    expect(
      attendeeListRowPropsEqual(
        { row, connected, onPress },
        { row: { ...row, issuedCount: 1 }, connected, onPress },
      ),
    ).toBe(false);
  });

  it("re-renders when connectivity flips, since that reveals the offline cloud", () => {
    const onPress = vi.fn();
    expect(
      attendeeListRowPropsEqual(
        { row, connected: true, onPress },
        { row, connected: false, onPress },
      ),
    ).toBe(false);
  });
});
