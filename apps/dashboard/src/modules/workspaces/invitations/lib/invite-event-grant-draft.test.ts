import { describe, expect, it } from "vitest";
import {
  addGrantToDraft,
  removeGrantFromDraftAt,
  setGrantRoleAt,
} from "./invite-event-grant-draft";

const A = { eventId: "ev-a", roleId: "er-a" };
const B = { eventId: "ev-b", roleId: "er-b" };
const A2 = { eventId: "ev-a", roleId: "er-x" };

describe("addGrantToDraft", () => {
  it("appends a new grant, preserving order", () => {
    expect(
      addGrantToDraft([B, A], { eventId: "ev-c", roleId: "er-c" }),
    ).toEqual([B, A, { eventId: "ev-c", roleId: "er-c" }]);
  });
  it("no-ops on exact (eventId, roleId) duplicate", () => {
    expect(addGrantToDraft([A, B], A)).toEqual([A, B]);
  });
  it("allows the same event with a different role", () => {
    expect(addGrantToDraft([A], A2)).toEqual([A, A2]);
  });
});

describe("removeGrantFromDraftAt", () => {
  it("removes the entry at the index", () => {
    expect(removeGrantFromDraftAt([A, B], 0)).toEqual([B]);
    expect(removeGrantFromDraftAt([A, B], 1)).toEqual([A]);
  });
  it("returns the draft unchanged on out-of-range index", () => {
    expect(removeGrantFromDraftAt([A], -1)).toEqual([A]);
    expect(removeGrantFromDraftAt([A], 99)).toEqual([A]);
  });
});

describe("setGrantRoleAt", () => {
  it("rewrites only the targeted row", () => {
    expect(setGrantRoleAt([A, B], 0, "er-zzz")).toEqual([
      { eventId: "ev-a", roleId: "er-zzz" },
      B,
    ]);
  });
  it("no-ops on out-of-range indexes", () => {
    expect(setGrantRoleAt([A], 5, "er-x")).toEqual([A]);
  });
});
