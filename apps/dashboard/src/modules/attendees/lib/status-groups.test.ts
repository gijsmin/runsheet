import { describe, expect, it } from "vitest";
import type { AttendeeGroupCount } from "@/modules/attendees/api/use-attendees-list";
import {
  ATTENDEE_STATUS_GROUP_ORDER,
  fillAttendeeStatusGroupCounts,
  getAttendeeStatusGroupCount,
} from "@/modules/attendees/lib/status-groups";

const counts = (entries: AttendeeGroupCount[]): AttendeeGroupCount[] => entries;

describe("fillAttendeeStatusGroupCounts", () => {
  it("returns all sections in the fixed pending → approved → declined order", () => {
    const result = fillAttendeeStatusGroupCounts(
      counts([
        { status: "APPROVED", count: 12 },
        { status: "PENDING", count: 3 },
        { status: "DECLINED", count: 1 },
      ]),
    );
    expect(result.map((entry) => entry.status)).toEqual([
      ...ATTENDEE_STATUS_GROUP_ORDER,
    ]);
    expect(result).toEqual([
      { status: "PENDING", count: 3 },
      { status: "APPROVED", count: 12 },
      { status: "DECLINED", count: 1 },
    ]);
  });

  it("fills missing statuses with 0 so every configured section renders", () => {
    const result = fillAttendeeStatusGroupCounts(
      counts([{ status: "APPROVED", count: 5 }]),
    );
    expect(result).toEqual([
      { status: "PENDING", count: 0 },
      { status: "APPROVED", count: 5 },
      { status: "DECLINED", count: 0 },
    ]);
  });

  it("ignores statuses outside the rendered set", () => {
    const result = fillAttendeeStatusGroupCounts(
      counts([
        { status: "APPROVED", count: 5 },
        // A future/unrendered status must not leak into a section.
        { status: "ISSUED" as AttendeeGroupCount["status"], count: 9 },
      ]),
    );
    expect(result.some((entry) => entry.count === 9)).toBe(false);
    expect(result).toHaveLength(ATTENDEE_STATUS_GROUP_ORDER.length);
  });

  it("returns all-zero sections for an empty facet set", () => {
    const result = fillAttendeeStatusGroupCounts(counts([]));
    expect(result).toEqual([
      { status: "PENDING", count: 0 },
      { status: "APPROVED", count: 0 },
      { status: "DECLINED", count: 0 },
    ]);
  });
});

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
