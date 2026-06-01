import { describe, expect, it } from "vitest";
import { ApiError } from "@/core/errors/api-error";
import { assertExactItemReorderSet, orderedItemIdsUnchanged } from "./reorder";

describe("assertExactItemReorderSet", () => {
  it("accepts exact reordered item ids", () => {
    expect(() =>
      assertExactItemReorderSet(["item-2", "item-1"], ["item-1", "item-2"]),
    ).not.toThrow();
  });

  it("rejects duplicates, missing ids, and foreign ids", () => {
    expect(() =>
      assertExactItemReorderSet(["item-1", "item-1"], ["item-1", "item-2"]),
    ).toThrow(ApiError);
    expect(() =>
      assertExactItemReorderSet(["item-1"], ["item-1", "item-2"]),
    ).toThrow(ApiError);
    expect(() =>
      assertExactItemReorderSet(["item-1", "other"], ["item-1", "item-2"]),
    ).toThrow(ApiError);
  });
});

describe("orderedItemIdsUnchanged", () => {
  it("detects unchanged order", () => {
    expect(
      orderedItemIdsUnchanged(["item-1", "item-2"], ["item-1", "item-2"]),
    ).toBe(true);
    expect(
      orderedItemIdsUnchanged(["item-2", "item-1"], ["item-1", "item-2"]),
    ).toBe(false);
  });
});
