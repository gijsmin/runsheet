import { describe, expect, it } from "vitest";
import {
  DEFAULT_ITEM_LIST_SEARCH,
  parseItemListSearch,
} from "./item-list-search";

describe("parseItemListSearch", () => {
  it("returns the defaults for empty params", () => {
    expect(parseItemListSearch({})).toEqual(DEFAULT_ITEM_LIST_SEARCH);
  });

  it("reads the canonical params", () => {
    expect(parseItemListSearch({ filter: "all", search: "lanyard" })).toEqual({
      filter: "all",
      search: "lanyard",
    });
  });

  it("falls back to the q alias for search", () => {
    expect(parseItemListSearch({ q: "voucher" })).toEqual({
      filter: "active",
      search: "voucher",
    });
  });

  it("prefers the canonical search key over its alias", () => {
    expect(
      parseItemListSearch({ search: "canonical", q: "alias" }).search,
    ).toBe("canonical");
  });

  it("falls back to the default filter for an unknown value", () => {
    expect(parseItemListSearch({ filter: "bogus" }).filter).toBe("active");
  });

  it("ignores non-string param values", () => {
    expect(parseItemListSearch({ filter: 1, search: 42 })).toEqual(
      DEFAULT_ITEM_LIST_SEARCH,
    );
  });
});
