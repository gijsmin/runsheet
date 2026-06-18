import { describe, expect, it } from "vitest";
import {
  ALL_GUESTLISTS_SLUG,
  ATTENDEES_CREATE_TO,
  ATTENDEES_DETAIL_TO,
  ATTENDEES_LIST_TO,
  type AttendeeDetailTab,
  getAttendeeDetailTabSegment,
  normalizeGuestlistSlug,
  parseAttendeeDetailTab,
} from "./attendee-routes";

describe("attendee route targets", () => {
  it("use a required $guestlistSlug segment, not the optional form", () => {
    // Regression guard: an optional `{-$guestlistSlug}` let the detail route
    // match a single-segment list URL (`/attendees/crew`).
    for (const to of [
      ATTENDEES_LIST_TO,
      ATTENDEES_CREATE_TO,
      ATTENDEES_DETAIL_TO,
    ]) {
      expect(to).toContain("/attendees/$guestlistSlug");
      expect(to).not.toContain("{-$guestlistSlug}");
    }
  });

  it("nests $attendeeId under the guestlist for the detail route", () => {
    expect(ATTENDEES_DETAIL_TO).toContain(
      "/attendees/$guestlistSlug/$attendeeId",
    );
  });

  it("keeps create a static segment so it outranks $attendeeId", () => {
    expect(ATTENDEES_CREATE_TO).toContain("/attendees/$guestlistSlug/new");
  });
});

describe("normalizeGuestlistSlug", () => {
  it("normalizes a missing guestlist segment to the all scope", () => {
    expect(normalizeGuestlistSlug(undefined)).toBe(ALL_GUESTLISTS_SLUG);
  });

  it("keeps a real guestlist slug", () => {
    expect(normalizeGuestlistSlug("crew")).toBe("crew");
  });
});

describe("parseAttendeeDetailTab", () => {
  it("defaults a missing segment to overview", () => {
    expect(parseAttendeeDetailTab(undefined)).toBe("overview");
  });

  it("maps the supported segments to tabs", () => {
    expect(parseAttendeeDetailTab("remarks")).toBe("remarks");
    // `activity` is the URL segment for the History tab.
    expect(parseAttendeeDetailTab("activity")).toBe("history");
  });

  it("maps the legacy `notes` segment to the Remarks tab (backward-compat)", () => {
    expect(parseAttendeeDetailTab("notes")).toBe("remarks");
  });

  it("falls back to overview for an unknown segment", () => {
    expect(parseAttendeeDetailTab("related")).toBe("overview");
    expect(parseAttendeeDetailTab("history")).toBe("overview");
    // The Items tab folded into Overview; the stale `items` segment now parses
    // as overview (no redirect — active development, backward-compat not needed).
    expect(parseAttendeeDetailTab("items")).toBe("overview");
  });
});

describe("getAttendeeDetailTabSegment", () => {
  it("omits the segment for overview", () => {
    expect(getAttendeeDetailTabSegment("overview")).toBeUndefined();
  });

  it("maps history to the activity segment", () => {
    expect(getAttendeeDetailTabSegment("history")).toBe("activity");
  });

  it("maps remarks to the remarks segment", () => {
    expect(getAttendeeDetailTabSegment("remarks")).toBe("remarks");
  });

  it("round-trips every tab through its segment", () => {
    const tabs: AttendeeDetailTab[] = ["overview", "remarks", "history"];
    for (const tab of tabs) {
      expect(parseAttendeeDetailTab(getAttendeeDetailTabSegment(tab))).toBe(
        tab,
      );
    }
  });
});
