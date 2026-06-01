import { describe, expect, it } from "vitest";
import {
  ATTENDEE_STATUS_FILTER_VALUES,
  isAttendeeStatusFilter,
} from "@/modules/attendees/lib/attendee-status-filter";

describe("ATTENDEE_STATUS_FILTER_VALUES", () => {
  it("keeps the all option before workflow status groups", () => {
    expect(ATTENDEE_STATUS_FILTER_VALUES).toEqual([
      "all",
      "PENDING",
      "APPROVED",
      "DECLINED",
    ]);
  });
});

describe("isAttendeeStatusFilter", () => {
  it("accepts known attendee status filter values", () => {
    for (const value of ATTENDEE_STATUS_FILTER_VALUES) {
      expect(isAttendeeStatusFilter(value)).toBe(true);
    }
  });

  it("rejects unknown filter values", () => {
    expect(isAttendeeStatusFilter("WAITLISTED")).toBe(false);
    expect(isAttendeeStatusFilter("")).toBe(false);
  });
});
