import { attendeeRelationTypeKeys } from "@runsheet/validation";
import { describe, expect, it } from "vitest";
import {
  filterRelationTypes,
  isRelationTypeKey,
  relationTypeMatches,
} from "./relation-type";

// Stand-in label resolver: a Title-cased version of the key. The real labels
// come from i18n; the helper only needs *a* label to match against.
const label = (key: (typeof attendeeRelationTypeKeys)[number]): string =>
  key
    .split("_")
    .map((part) => `${part[0]?.toUpperCase()}${part.slice(1)}`)
    .join(" ");

describe("isRelationTypeKey", () => {
  it("accepts every stable key", () => {
    for (const key of attendeeRelationTypeKeys) {
      expect(isRelationTypeKey(key)).toBe(true);
    }
  });

  it("rejects unknown values, null, and undefined", () => {
    expect(isRelationTypeKey("Manager")).toBe(false);
    expect(isRelationTypeKey("best_friend")).toBe(false);
    expect(isRelationTypeKey("")).toBe(false);
    expect(isRelationTypeKey(null)).toBe(false);
    expect(isRelationTypeKey(undefined)).toBe(false);
  });
});

describe("relationTypeMatches", () => {
  it("matches by translated label (case-insensitive)", () => {
    expect(relationTypeMatches("manager", "manage", "Manager")).toBe(true);
    expect(relationTypeMatches("vip_host", "VIP", "VIP host")).toBe(true);
  });

  it("matches by stable key with separators treated as spaces", () => {
    expect(relationTypeMatches("plus_one", "plus one", "Plus-one")).toBe(true);
    expect(relationTypeMatches("parent_guardian", "parent_guardian", "x")).toBe(
      true,
    );
  });

  it("matches the required +1 and plus one aliases", () => {
    expect(relationTypeMatches("plus_one", "+1", "Plus-one")).toBe(true);
    expect(relationTypeMatches("plus_one", "plus one", "Plus-one")).toBe(true);
  });

  it("does not match unrelated keys for an alias query", () => {
    expect(relationTypeMatches("manager", "+1", "Manager")).toBe(false);
  });

  it("treats an empty query as a match (full list)", () => {
    expect(relationTypeMatches("driver", "", "Driver")).toBe(true);
    expect(relationTypeMatches("driver", "   ", "Driver")).toBe(true);
  });
});

describe("filterRelationTypes", () => {
  it("returns the full key set for an empty query, in canonical order", () => {
    expect(filterRelationTypes("", label)).toEqual([
      ...attendeeRelationTypeKeys,
    ]);
  });

  it("narrows to the plus_one key for the +1 alias", () => {
    expect(filterRelationTypes("+1", label)).toEqual(["plus_one"]);
  });

  it("narrows by label substring", () => {
    expect(filterRelationTypes("contact", label)).toEqual([
      "speaker_contact",
      "sponsor_contact",
      "security_contact",
      "press_contact",
    ]);
  });

  it("only ever returns known keys", () => {
    const keys = new Set<string>(attendeeRelationTypeKeys);
    for (const query of ["a", "z", "lead", "+1", "vip", "", "manage"]) {
      for (const result of filterRelationTypes(query, label)) {
        expect(keys.has(result)).toBe(true);
      }
    }
  });
});
