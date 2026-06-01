import { describe, expect, it } from "vitest";
import {
  type AttendeeFilterLabels,
  getAttendeeFilterChips,
} from "./attendee-filter-chips";

const labels: AttendeeFilterLabels = {
  search: "Search",
  status: "Status",
  statuses: {
    PENDING: "Pending review",
    APPROVED: "Approved",
    DECLINED: "Declined",
  },
};

describe("getAttendeeFilterChips", () => {
  it("builds chips for the search-param filters and clears one facet at a time", () => {
    const chips = getAttendeeFilterChips(
      { search: "Lina", status: "PENDING" },
      labels,
    );

    expect(
      chips.map((chip) => ({
        key: chip.key,
        label: chip.label,
        value: chip.value,
        nextSearch: chip.nextSearch,
      })),
    ).toEqual([
      {
        key: "search",
        label: "Search",
        value: "Lina",
        nextSearch: { search: "", status: "PENDING" },
      },
      {
        key: "status",
        label: "Status",
        value: "Pending review",
        nextSearch: { search: "Lina", status: "all" },
      },
    ]);
  });

  it("returns no chips for the default state", () => {
    expect(
      getAttendeeFilterChips({ search: "", status: "all" }, labels),
    ).toEqual([]);
  });
});
