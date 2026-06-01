import { describe, expect, it } from "vitest";
import {
  addGrantToDraft,
  draftContainsGrant,
  eventIdsInDraft,
  removeGrantFromDraftAt,
  setGrantRoleAt,
} from "./invite-event-grant-draft";

const A = { eventId: "ev-a", roleId: "er-a" };
const B = { eventId: "ev-b", roleId: "er-b" };
const A2 = { eventId: "ev-a", roleId: "er-x" };

describe("draftContainsGrant", () => {
  it("returns true when (eventId, roleId) matches a row", () => {
    expect(draftContainsGrant([A, B], A)).toBe(true);
  });
  it("returns false when only eventId matches but role differs", () => {
    expect(draftContainsGrant([A], A2)).toBe(false);
  });
  it("returns false for empty draft", () => {
    expect(draftContainsGrant([], A)).toBe(false);
  });
});

describe("addGrantToDraft", () => {
  it("appends a new grant", () => {
    expect(addGrantToDraft([A], B)).toEqual([A, B]);
  });
  it("no-ops on exact duplicate", () => {
    expect(addGrantToDraft([A, B], A)).toEqual([A, B]);
  });
  it("preserves order when adding", () => {
    expect(
      addGrantToDraft([B, A], { eventId: "ev-c", roleId: "er-c" }),
    ).toEqual([B, A, { eventId: "ev-c", roleId: "er-c" }]);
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
    const draft = [A, B];
    const updated = setGrantRoleAt(draft, 0, "er-zzz");
    expect(updated).toEqual([{ eventId: "ev-a", roleId: "er-zzz" }, B]);
  });
  it("no-ops on out-of-range indexes", () => {
    expect(setGrantRoleAt([A], 5, "er-x")).toEqual([A]);
  });
});

describe("eventIdsInDraft", () => {
  it("returns the set of unique eventIds", () => {
    const ids = eventIdsInDraft([A, A2, B]);
    expect(ids).toEqual(new Set(["ev-a", "ev-b"]));
  });
});
