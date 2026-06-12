import type { EventDate } from "@runsheet/database";
import { describe, expect, it } from "vitest";
import { ApiError } from "@/core/errors/api-error";
import {
  removedEventDateIds,
  resolveAttendeeEventDateIds,
  sameEventDateIdSet,
} from "./attendee-dates";

const makeDate = (id: string, day: number, isShowDay = false): EventDate => ({
  id,
  workspaceId: "ws",
  eventId: "ev",
  startsAt: new Date(Date.UTC(2026, 5, day, 9)),
  endsAt: new Date(Date.UTC(2026, 5, day, 17)),
  name: null,
  isShowDay,
  createdBy: null,
  updatedBy: null,
  createdAt: new Date(Date.UTC(2026, 0, 1)),
  updatedAt: new Date(Date.UTC(2026, 0, 1)),
});

const fri = makeDate("fri", 19);
const sat = makeDate("sat", 20, true);
const sun = makeDate("sun", 21, true);

describe("resolveAttendeeEventDateIds", () => {
  it("returns [] for a zero-date event", () => {
    expect(
      resolveAttendeeEventDateIds({ eventDates: [], inputEventDateIds: [] }),
    ).toEqual([]);
    expect(
      resolveAttendeeEventDateIds({
        eventDates: [],
        inputEventDateIds: undefined,
      }),
    ).toEqual([]);
  });

  it("auto-assigns the single date when the event has exactly one", () => {
    const single = [fri];
    expect(
      resolveAttendeeEventDateIds({
        eventDates: single,
        inputEventDateIds: undefined,
      }),
    ).toEqual(["fri"]);
    expect(
      resolveAttendeeEventDateIds({
        eventDates: single,
        inputEventDateIds: [],
      }),
    ).toEqual(["fri"]);
    expect(
      resolveAttendeeEventDateIds({
        eventDates: single,
        inputEventDateIds: ["fri"],
      }),
    ).toEqual(["fri"]);
  });

  it("requires at least one date for multi-date events", () => {
    expect(() =>
      resolveAttendeeEventDateIds({
        eventDates: [fri, sat, sun],
        inputEventDateIds: undefined,
      }),
    ).toThrow(ApiError);
    expect(() =>
      resolveAttendeeEventDateIds({
        eventDates: [fri, sat, sun],
        inputEventDateIds: [],
      }),
    ).toThrow(ApiError);
  });

  it("dedupes and returns ids in stable event order", () => {
    expect(
      resolveAttendeeEventDateIds({
        eventDates: [fri, sat, sun],
        inputEventDateIds: ["sun", "fri", "fri"],
      }),
    ).toEqual(["fri", "sun"]);
  });

  it("rejects an id that does not belong to the event", () => {
    expect(() =>
      resolveAttendeeEventDateIds({
        eventDates: [fri, sat],
        inputEventDateIds: ["mon"],
      }),
    ).toThrow(ApiError);
  });
});

describe("sameEventDateIdSet", () => {
  it("is order- and duplicate-insensitive", () => {
    expect(sameEventDateIdSet(["a", "b"], ["b", "a"])).toBe(true);
    expect(sameEventDateIdSet(["a", "a", "b"], ["b", "a"])).toBe(true);
    expect(sameEventDateIdSet(["a"], ["a", "b"])).toBe(false);
  });
});

describe("removedEventDateIds", () => {
  it("returns ids dropped from current, deduped", () => {
    expect(removedEventDateIds(["a", "b", "c"], ["b"])).toEqual(["a", "c"]);
    expect(removedEventDateIds(["a", "a"], ["a"])).toEqual([]);
  });
});
