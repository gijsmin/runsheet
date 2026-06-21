import { describe, expect, it } from "vitest";
import {
  type CheckInRosterEdgeInput,
  toCheckInRow,
} from "./check-in-row-model";
import type { CheckInAttendeeStatus } from "./types";

const edge = (overrides: {
  status?: CheckInAttendeeStatus;
  dateIds?: string[];
  checkedInAt?: string | null;
  /** The date the check-in is recorded against (defaults to "d1"; null = date-less). */
  checkInDateId?: string | null;
}): CheckInRosterEdgeInput => ({
  remarkCount: 2,
  itemSummary: { assigned: 3, issued: 1, issuable: 2 },
  node: {
    id: "a1",
    displayId: "CRW-1",
    name: "Ana Crew",
    status: overrides.status ?? "APPROVED",
    guestlist: { name: "Crew", color: "#5E6AD2" },
    eventDates: (overrides.dateIds ?? ["d1"]).map((id) => ({ id })),
    checkIns:
      overrides.checkedInAt === undefined
        ? []
        : [
            {
              checkedInAt: overrides.checkedInAt ?? "",
              eventDate:
                overrides.checkInDateId === null
                  ? null
                  : { id: overrides.checkInDateId ?? "d1" },
            },
          ],
  },
});

describe("toCheckInRow", () => {
  it("treats every attendee as in-scope for single-date events", () => {
    const row = toCheckInRow(edge({ dateIds: [] }), {
      activeDateId: "d1",
      single: true,
    });
    expect(row.attendingActiveDate).toBe(true);
    expect(row.muted).toBe(false);
  });

  it("mutes attendees not attending the active date (multi-date)", () => {
    const attending = toCheckInRow(edge({ dateIds: ["d1", "d2"] }), {
      activeDateId: "d1",
      single: false,
    });
    expect(attending.attendingActiveDate).toBe(true);
    expect(attending.muted).toBe(false);

    const offDate = toCheckInRow(edge({ dateIds: ["d2"] }), {
      activeDateId: "d1",
      single: false,
    });
    expect(offDate.attendingActiveDate).toBe(false);
    expect(offDate.muted).toBe(true);
  });

  it("mutes declined attendees even when in scope", () => {
    const row = toCheckInRow(edge({ status: "DECLINED", dateIds: ["d1"] }), {
      activeDateId: "d1",
      single: false,
    });
    expect(row.muted).toBe(true);
  });

  it("reads check-in state and carries counts", () => {
    const row = toCheckInRow(edge({ checkedInAt: "2026-06-20T08:10:00Z" }), {
      activeDateId: "d1",
      single: false,
    });
    expect(row.checkedIn).toBe(true);
    expect(row.checkedInAt).toBe("2026-06-20T08:10:00Z");
    expect(row.items).toEqual({ assigned: 3, issued: 1, issuable: 2 });
    expect(row.remarkCount).toBe(2);
    expect(row.guestlistColor).toBe("#5E6AD2");
  });

  it("is checked in only for the date the check-in is recorded against", () => {
    // Checked in for d2 only; viewing d1 → not checked in for the active date.
    const viewingD1 = toCheckInRow(
      edge({
        checkedInAt: "2026-06-20T08:10:00Z",
        checkInDateId: "d2",
        dateIds: ["d1", "d2"],
      }),
      { activeDateId: "d1", single: false },
    );
    expect(viewingD1.checkedIn).toBe(false);
    expect(viewingD1.checkedInAt).toBeNull();

    // Same attendee, viewing d2 → checked in for the active date.
    const viewingD2 = toCheckInRow(
      edge({
        checkedInAt: "2026-06-20T08:10:00Z",
        checkInDateId: "d2",
        dateIds: ["d1", "d2"],
      }),
      { activeDateId: "d2", single: false },
    );
    expect(viewingD2.checkedIn).toBe(true);
    expect(viewingD2.checkedInAt).toBe("2026-06-20T08:10:00Z");
  });
});
