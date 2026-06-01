import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/app-error";
import type { EventDateDraft } from "@/modules/events/lib/event-date-draft";
import {
  duplicateEventDateRow,
  fromDateTimeLocalValue,
  getCardBannerState,
  isEndAfterStart,
  mapEventDateError,
  sortEventDates,
  validateEventDateRow,
} from "@/modules/events/lib/event-date-form";

const row = (overrides: Partial<EventDateDraft> = {}): EventDateDraft => ({
  id: "r1",
  name: "Main event",
  startsAt: new Date("2026-06-03T18:00:00.000Z"),
  endsAt: new Date("2026-06-04T00:30:00.000Z"),
  isShowDay: false,
  ...overrides,
});

describe("sortEventDates", () => {
  it("orders by startsAt then name", () => {
    const sorted = sortEventDates([
      { startsAt: "2026-02-01T10:00:00.000Z", name: "B" },
      { startsAt: "2026-01-01T10:00:00.000Z", name: "Z" },
      { startsAt: "2026-02-01T10:00:00.000Z", name: "A" },
    ]);
    expect(sorted.map((d) => d.name)).toEqual(["Z", "A", "B"]);
  });

  it("does not mutate the input", () => {
    const input = [
      { startsAt: "2026-02-01T10:00:00.000Z", name: "B" },
      { startsAt: "2026-01-01T10:00:00.000Z", name: "A" },
    ];
    sortEventDates(input);
    expect(input[0]?.name).toBe("B");
  });
});

describe("fromDateTimeLocalValue", () => {
  it("returns null for blank input", () => {
    expect(fromDateTimeLocalValue("")).toBeNull();
  });

  it("returns null for invalid input", () => {
    expect(fromDateTimeLocalValue("not-a-date")).toBeNull();
  });

  it("returns an ISO string for a valid value", () => {
    const iso = fromDateTimeLocalValue("2026-05-22T09:30");
    expect(iso).not.toBeNull();
    expect(new Date(iso as string).getMinutes()).toBe(30);
  });
});

describe("isEndAfterStart", () => {
  it("is true when end is after start", () => {
    expect(isEndAfterStart("2026-05-22T09:00", "2026-05-22T10:00")).toBe(true);
  });

  it("is false when end equals or precedes start", () => {
    expect(isEndAfterStart("2026-05-22T10:00", "2026-05-22T10:00")).toBe(false);
    expect(isEndAfterStart("2026-05-22T11:00", "2026-05-22T10:00")).toBe(false);
  });
});

describe("validateEventDateRow", () => {
  it("returns ok for a valid lone row", () => {
    expect(validateEventDateRow(row(), [row()])).toEqual({ kind: "ok" });
  });

  it("flags a missing start", () => {
    const r = row({ startsAt: null });
    expect(validateEventDateRow(r, [r])).toEqual({ kind: "missing-start" });
  });

  it("flags a missing end", () => {
    const r = row({ endsAt: null });
    expect(validateEventDateRow(r, [r])).toEqual({ kind: "missing-end" });
  });

  it("flags end equal to start", () => {
    const at = new Date("2026-06-03T18:00:00.000Z");
    const r = row({ startsAt: at, endsAt: new Date(at) });
    expect(validateEventDateRow(r, [r])).toEqual({ kind: "end-le-start" });
  });

  it("flags end before start", () => {
    const r = row({
      startsAt: new Date("2026-06-04T00:30:00.000Z"),
      endsAt: new Date("2026-06-03T18:00:00.000Z"),
    });
    expect(validateEventDateRow(r, [r])).toEqual({ kind: "end-le-start" });
  });

  it("flags an overlap with another row, naming it", () => {
    const a = row({ id: "a", name: "Load-in" });
    const b = row({
      id: "b",
      name: "Main event",
      startsAt: new Date("2026-06-03T20:00:00.000Z"),
      endsAt: new Date("2026-06-04T02:00:00.000Z"),
    });
    expect(validateEventDateRow(a, [a, b])).toEqual({
      kind: "overlap",
      withName: "Main event",
    });
  });

  it("uses a null name for an unnamed overlapping row", () => {
    const a = row({ id: "a", name: "Load-in" });
    const b = row({
      id: "b",
      name: null,
      startsAt: new Date("2026-06-03T20:00:00.000Z"),
      endsAt: new Date("2026-06-04T02:00:00.000Z"),
    });
    expect(validateEventDateRow(a, [a, b])).toEqual({
      kind: "overlap",
      withName: null,
    });
  });

  it("treats touching intervals as non-overlapping (half-open)", () => {
    const a = row({
      id: "a",
      startsAt: new Date("2026-06-03T10:00:00.000Z"),
      endsAt: new Date("2026-06-03T12:00:00.000Z"),
    });
    const b = row({
      id: "b",
      startsAt: new Date("2026-06-03T12:00:00.000Z"),
      endsAt: new Date("2026-06-03T14:00:00.000Z"),
    });
    expect(validateEventDateRow(a, [a, b])).toEqual({ kind: "ok" });
  });

  it("ignores other rows that are not yet valid", () => {
    const a = row({ id: "a" });
    const incomplete = row({ id: "b", startsAt: null, endsAt: null });
    expect(validateEventDateRow(a, [a, incomplete])).toEqual({ kind: "ok" });
  });

  it("does not overlap itself", () => {
    const a = row({ id: "a" });
    expect(validateEventDateRow(a, [a])).toEqual({ kind: "ok" });
  });
});

describe("duplicateEventDateRow", () => {
  it("copies the content fields verbatim", () => {
    expect(
      duplicateEventDateRow(row({ name: "Load-out", isShowDay: true })),
    ).toEqual({
      name: "Load-out",
      isShowDay: true,
      startsAt: new Date("2026-06-03T18:00:00.000Z"),
      endsAt: new Date("2026-06-04T00:30:00.000Z"),
    });
  });

  it("carries neither a client id nor a server id", () => {
    const copy = duplicateEventDateRow(row({ id: "a", serverId: "srv-a" }));
    expect("id" in copy).toBe(false);
    expect("serverId" in copy).toBe(false);
  });

  it("handles a null name and blank timestamps without crashing", () => {
    expect(
      duplicateEventDateRow(row({ name: null, startsAt: null, endsAt: null })),
    ).toEqual({ name: null, isShowDay: false, startsAt: null, endsAt: null });
  });
});

describe("getCardBannerState", () => {
  it("is null when every row is ok", () => {
    expect(getCardBannerState([{ kind: "ok" }, { kind: "ok" }])).toBeNull();
  });

  it("is warning when only overlaps are present", () => {
    expect(
      getCardBannerState([{ kind: "ok" }, { kind: "overlap", withName: "X" }]),
    ).toBe("warning");
  });

  it("is error when any row has a blocking error", () => {
    expect(getCardBannerState([{ kind: "ok" }, { kind: "missing-end" }])).toBe(
      "error",
    );
  });

  it("prefers error over warning", () => {
    expect(
      getCardBannerState([
        { kind: "overlap", withName: "X" },
        { kind: "end-le-start" },
      ]),
    ).toBe("error");
  });
});

describe("mapEventDateError", () => {
  const err = (code: "INVALID_INPUT", message: string, path?: string[]) =>
    new AppError({ code, message, path });

  it("maps overlap messages", () => {
    expect(mapEventDateError(err("INVALID_INPUT", "Event date overlaps"))).toBe(
      "events.settings.general.errors.dateOverlap",
    );
  });

  it("maps last-date guard messages", () => {
    expect(
      mapEventDateError(
        err("INVALID_INPUT", "Active event must keep at least one date"),
      ),
    ).toBe("events.settings.general.errors.lastDate");
  });

  it("maps ends-before-start via path", () => {
    expect(
      mapEventDateError(
        err("INVALID_INPUT", "endsAt must be after startsAt", ["endsAt"]),
      ),
    ).toBe("events.settings.general.errors.dateEndsBeforeStart");
  });

  it("falls back to a generic invalid message", () => {
    expect(mapEventDateError(err("INVALID_INPUT", "something else"))).toBe(
      "events.settings.general.errors.dateInvalid",
    );
  });
});
