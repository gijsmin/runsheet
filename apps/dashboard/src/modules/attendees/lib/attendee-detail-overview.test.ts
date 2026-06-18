import { describe, expect, it } from "vitest";
import type {
  AttendeeHistoryRow,
  Remark,
} from "@/modules/attendees/components/attendee-detail-page/attendee-detail-view-model";
import {
  hasMoreHistory,
  hasMoreRemarks,
  latestHistory,
  latestRemarks,
  OVERVIEW_HISTORY_CAP,
  OVERVIEW_REMARKS_CAP,
} from "./attendee-detail-overview";

const remark = (id: string): Remark => ({
  id,
  author: "A",
  initials: "A",
  when: "Mar 1",
  body: id,
});

const entry = (id: string): AttendeeHistoryRow => ({
  id,
  type: "attendee.created",
  createdAt: "2026-03-01T09:00:00.000Z",
});

const remarks = (n: number): Remark[] =>
  Array.from({ length: n }, (_, i) => remark(`n${i}`));
const history = (n: number): AttendeeHistoryRow[] =>
  Array.from({ length: n }, (_, i) => entry(`h${i}`));

describe("attendee detail overview caps", () => {
  it("caps are 5 remarks, 5 history", () => {
    expect(OVERVIEW_REMARKS_CAP).toBe(5);
    expect(OVERVIEW_HISTORY_CAP).toBe(5);
  });

  it("latestRemarks keeps the first 5 in order", () => {
    const result = latestRemarks(remarks(8));
    expect(result.map((item) => item.id)).toEqual([
      "n0",
      "n1",
      "n2",
      "n3",
      "n4",
    ]);
  });

  it("latestRemarks returns all when 5 or fewer", () => {
    expect(latestRemarks(remarks(3))).toHaveLength(3);
  });

  it("latestHistory keeps the first 5", () => {
    expect(latestHistory(history(8))).toHaveLength(5);
  });

  it("view-all links show only past the cap", () => {
    expect(hasMoreRemarks(5)).toBe(false);
    expect(hasMoreRemarks(6)).toBe(true);
    expect(hasMoreHistory(5)).toBe(false);
    expect(hasMoreHistory(6)).toBe(true);
  });
});
