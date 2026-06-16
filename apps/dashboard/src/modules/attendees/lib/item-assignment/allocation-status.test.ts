import { describe, expect, it } from "vitest";
import {
  breakdownTotal,
  STATUS_TONE,
  toStatusSegments,
} from "./allocation-status";

describe("STATUS_TONE", () => {
  it("maps each active status to its v2.5 color family", () => {
    expect(STATUS_TONE).toEqual({
      approved: "green",
      pending: "yellow",
      requested: "blue",
    });
  });
});

describe("breakdownTotal", () => {
  it("sums approved + pending + requested", () => {
    expect(breakdownTotal({ approved: 4, pending: 4, requested: 2 })).toBe(10);
    expect(breakdownTotal({ approved: 0, pending: 0, requested: 0 })).toBe(0);
  });
});

describe("toStatusSegments", () => {
  it("returns no segments for an empty breakdown (drives the no-underline zero cell)", () => {
    expect(toStatusSegments({ approved: 0, pending: 0, requested: 0 })).toEqual(
      [],
    );
  });

  it("returns a single weighted segment for a single-status cell", () => {
    expect(toStatusSegments({ approved: 3, pending: 0, requested: 0 })).toEqual(
      [{ tone: "approved", weight: 3 }],
    );
    expect(toStatusSegments({ approved: 0, pending: 5, requested: 0 })).toEqual(
      [{ tone: "pending", weight: 5 }],
    );
    expect(toStatusSegments({ approved: 0, pending: 0, requested: 2 })).toEqual(
      [{ tone: "requested", weight: 2 }],
    );
  });

  it("orders mixed segments approved → pending → requested and drops zero portions", () => {
    expect(toStatusSegments({ approved: 4, pending: 4, requested: 2 })).toEqual(
      [
        { tone: "approved", weight: 4 },
        { tone: "pending", weight: 4 },
        { tone: "requested", weight: 2 },
      ],
    );
    expect(toStatusSegments({ approved: 2, pending: 0, requested: 1 })).toEqual(
      [
        { tone: "approved", weight: 2 },
        { tone: "requested", weight: 1 },
      ],
    );
  });
});
