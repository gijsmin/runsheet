import { describe, expect, it } from "vitest";
import {
  DEFAULT_GUESTLIST_LIST_SEARCH,
  parseGuestlistListSearch,
} from "./guestlist-list-search";

describe("parseGuestlistListSearch", () => {
  it("returns the defaults for empty params", () => {
    expect(parseGuestlistListSearch({})).toEqual(DEFAULT_GUESTLIST_LIST_SEARCH);
  });

  it("reads the canonical params", () => {
    expect(
      parseGuestlistListSearch({ filter: "archived", search: "crew" }),
    ).toEqual({ filter: "archived", search: "crew" });
  });

  it("falls back to the q alias for search", () => {
    expect(parseGuestlistListSearch({ q: "vip" })).toEqual({
      filter: "active",
      search: "vip",
    });
  });

  it("prefers the canonical search key over its alias", () => {
    expect(
      parseGuestlistListSearch({ search: "canonical", q: "alias" }).search,
    ).toBe("canonical");
  });

  it("falls back to the default filter for an unknown value", () => {
    expect(parseGuestlistListSearch({ filter: "bogus" }).filter).toBe("active");
  });

  it("ignores non-string param values", () => {
    expect(parseGuestlistListSearch({ filter: 1, search: 42 })).toEqual(
      DEFAULT_GUESTLIST_LIST_SEARCH,
    );
  });
});
