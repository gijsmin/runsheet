import { describe, expect, it } from "vitest";
import {
  getCreateAttendeeIssues,
  summarizeSelectedDates,
} from "@/modules/attendees/lib/create-attendee-summary";

const dates = [{ id: "ed_fri" }, { id: "ed_sat" }, { id: "ed_sun" }];

describe("summarizeSelectedDates", () => {
  it("counts selected against total", () => {
    expect(summarizeSelectedDates(["ed_sat", "ed_sun"], dates)).toEqual({
      selected: 2,
      total: 3,
    });
  });

  it("ignores stale ids and de-dupes so selected never exceeds total", () => {
    expect(
      summarizeSelectedDates(["ed_sat", "ed_sat", "ed_ghost"], dates),
    ).toEqual({ selected: 1, total: 3 });
  });

  it("handles zero-date events", () => {
    expect(summarizeSelectedDates([], [])).toEqual({ selected: 0, total: 0 });
  });
});

describe("getCreateAttendeeIssues", () => {
  it("is empty when everything is valid (Ready to create)", () => {
    expect(
      getCreateAttendeeIssues({
        nameValid: true,
        emailValid: true,
        datesRequiredButEmpty: false,
        requiredFieldsComplete: true,
      }),
    ).toEqual([]);
  });

  it("lists blocking issues in order", () => {
    expect(
      getCreateAttendeeIssues({
        nameValid: false,
        emailValid: true,
        datesRequiredButEmpty: true,
        requiredFieldsComplete: false,
      }),
    ).toEqual(["name-required", "dates-required", "fields-incomplete"]);
  });

  it("flags an invalid email", () => {
    expect(
      getCreateAttendeeIssues({
        nameValid: true,
        emailValid: false,
        datesRequiredButEmpty: false,
        requiredFieldsComplete: true,
      }),
    ).toEqual(["email-invalid"]);
  });
});
