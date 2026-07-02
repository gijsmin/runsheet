import { describe, expect, it } from "vitest";
import type { AttendeeGroupCount } from "@/modules/attendees/api/use-attendees-list";
import { getAttendeeStatusGroupCount } from "@/modules/attendees/lib/status-groups";

const counts = (entries: AttendeeGroupCount[]): AttendeeGroupCount[] => entries;

describe("getAttendeeStatusGroupCount", () => {
  it("reads a present status count", () => {
    expect(
      getAttendeeStatusGroupCount(
        counts([{ status: "PENDING", count: 7 }]),
        "PENDING",
      ),
    ).toBe(7);
  });

  it("defaults a missing status count to 0", () => {
    expect(
      getAttendeeStatusGroupCount(
        counts([{ status: "PENDING", count: 7 }]),
        "DECLINED",
      ),
    ).toBe(0);
  });
});
