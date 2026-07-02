import { describe, expect, it } from "vitest";
import { ApiError } from "@/core/errors/api-error";
import { assertExactReorderSet, orderedIdsUnchanged } from "./reorder";

describe("assertExactReorderSet", () => {
  it("accepts exact reordered ids", () => {
    expect(() =>
      assertExactReorderSet(["item-2", "item-1"], ["item-1", "item-2"], "ids"),
    ).not.toThrow();
  });

  it("rejects duplicates, missing ids, and foreign ids", () => {
    expect(() =>
      assertExactReorderSet(["item-1", "item-1"], ["item-1", "item-2"], "ids"),
    ).toThrow(ApiError);
    expect(() =>
      assertExactReorderSet(["item-1"], ["item-1", "item-2"], "ids"),
    ).toThrow(ApiError);
    expect(() =>
      assertExactReorderSet(["item-1", "other"], ["item-1", "item-2"], "ids"),
    ).toThrow(ApiError);
  });

  it("names the given input field in the error path", () => {
    try {
      assertExactReorderSet(["a", "a"], ["a", "b"], "itemIds");
      throw new Error("expected ApiError");
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError);
      expect((err as ApiError).path).toEqual(["itemIds"]);
    }
  });
});

describe("orderedIdsUnchanged", () => {
  it("detects unchanged order", () => {
    expect(
      orderedIdsUnchanged(["item-1", "item-2"], ["item-1", "item-2"]),
    ).toBe(true);
    expect(
      orderedIdsUnchanged(["item-2", "item-1"], ["item-1", "item-2"]),
    ).toBe(false);
  });
});
