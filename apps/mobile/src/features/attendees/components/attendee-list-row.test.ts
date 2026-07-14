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
  syncStatus: "synced",
  deletedRemotely: false,
};

describe("attendeeListRowPropsEqual", () => {
  it("ignores object identity but detects a rendered scalar change", () => {
    const onPress = vi.fn();
    expect(
      attendeeListRowPropsEqual({ row, onPress }, { row: { ...row }, onPress }),
    ).toBe(true);
    expect(
      attendeeListRowPropsEqual(
        { row, onPress },
        { row: { ...row, checkedIn: true }, onPress },
      ),
    ).toBe(false);
  });
});
