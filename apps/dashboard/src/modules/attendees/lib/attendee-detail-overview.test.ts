import { describe, expect, it } from "vitest";
import type {
  AttendeeHistoryRow,
  Note,
} from "@/modules/attendees/components/attendee-detail-page/attendee-detail-view-model";
import {
  hasMoreHistory,
  hasMoreNotes,
  latestHistory,
  latestNotes,
  OVERVIEW_HISTORY_CAP,
  OVERVIEW_ITEM_GROUP_CAP,
  OVERVIEW_NOTES_CAP,
} from "./attendee-detail-overview";

const note = (id: string): Note => ({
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

const notes = (n: number): Note[] =>
  Array.from({ length: n }, (_, i) => note(`n${i}`));
const history = (n: number): AttendeeHistoryRow[] =>
  Array.from({ length: n }, (_, i) => entry(`h${i}`));

describe("attendee detail overview caps", () => {
  it("caps are 5 notes, 5 history, 6 item groups", () => {
    expect(OVERVIEW_NOTES_CAP).toBe(5);
    expect(OVERVIEW_HISTORY_CAP).toBe(5);
    expect(OVERVIEW_ITEM_GROUP_CAP).toBe(6);
  });

  it("latestNotes keeps the first 5 in order", () => {
    const result = latestNotes(notes(8));
    expect(result.map((item) => item.id)).toEqual([
      "n0",
      "n1",
      "n2",
      "n3",
      "n4",
    ]);
  });

  it("latestNotes returns all when 5 or fewer", () => {
    expect(latestNotes(notes(3))).toHaveLength(3);
  });

  it("latestHistory keeps the first 5", () => {
    expect(latestHistory(history(8))).toHaveLength(5);
  });

  it("view-all links show only past the cap", () => {
    expect(hasMoreNotes(5)).toBe(false);
    expect(hasMoreNotes(6)).toBe(true);
    expect(hasMoreHistory(5)).toBe(false);
    expect(hasMoreHistory(6)).toBe(true);
  });
});
