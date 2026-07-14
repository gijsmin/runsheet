import { describe, expect, it } from "vitest";
import type { StoredCustomField } from "../attendee.types";
import { diffGuestlistFieldCarryover } from "./guestlist-carryover";

const field = (
  id: string,
  overrides: Partial<StoredCustomField> = {},
): StoredCustomField => ({
  id,
  label: id,
  key: id,
  type: "text",
  required: false,
  options: null,
  sortOrder: 0,
  status: "ACTIVE",
  ...overrides,
});

describe("diffGuestlistFieldCarryover", () => {
  it("carries a value to the target field with the same key + type", () => {
    const from = [field("a1", { key: "diet", type: "text" })];
    const to = [field("b1", { key: "diet", type: "text" })];
    const result = diffGuestlistFieldCarryover(from, to, { a1: "vegan" });
    expect(result.carried).toEqual({ b1: "vegan" });
    expect(result.dropped).toEqual([]);
  });

  it("drops a value with no matching key/type in the target", () => {
    const from = [field("a1", { key: "diet", label: "Diet", type: "text" })];
    const to = [field("b1", { key: "size", type: "text" })];
    const result = diffGuestlistFieldCarryover(from, to, { a1: "vegan" });
    expect(result.carried).toEqual({});
    expect(result.dropped).toEqual(["Diet"]);
  });

  it("drops when key matches but type differs", () => {
    const from = [field("a1", { key: "x", label: "X", type: "text" })];
    const to = [field("b1", { key: "x", type: "number" })];
    const result = diffGuestlistFieldCarryover(from, to, { a1: "5" });
    expect(result.dropped).toEqual(["X"]);
  });

  it("keeps a select value only when it exists in the target options", () => {
    const from = [field("a1", { key: "tier", label: "Tier", type: "select" })];
    const to = [
      field("b1", {
        key: "tier",
        type: "select",
        options: [{ value: "gold" }, { value: "silver" }],
      }),
    ];
    expect(
      diffGuestlistFieldCarryover(from, to, { a1: "gold" }).carried,
    ).toEqual({ b1: "gold" });
    expect(
      diffGuestlistFieldCarryover(from, to, { a1: "bronze" }).dropped,
    ).toEqual(["Tier"]);
  });

  it("keeps the multi_select intersection, drops when empty", () => {
    const from = [field("a1", { key: "m", label: "M", type: "multi_select" })];
    const to = [
      field("b1", {
        key: "m",
        type: "multi_select",
        options: [{ value: "a" }, { value: "b" }],
      }),
    ];
    expect(
      diffGuestlistFieldCarryover(from, to, { a1: ["a", "c"] }).carried,
    ).toEqual({ b1: ["a"] });
    expect(
      diffGuestlistFieldCarryover(from, to, { a1: ["c", "d"] }).dropped,
    ).toEqual(["M"]);
  });

  it("ignores empty values entirely", () => {
    const from = [field("a1", { key: "x", type: "text" })];
    const to = [field("b1", { key: "x", type: "text" })];
    const result = diffGuestlistFieldCarryover(from, to, { a1: "" });
    expect(result.carried).toEqual({});
    expect(result.dropped).toEqual([]);
  });
});
