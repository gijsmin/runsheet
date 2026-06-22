import { describe, expect, it } from "vitest";
import { DEFAULT_CHECK_IN_SEARCH, parseCheckInSearch } from "./check-in-search";

describe("parseCheckInSearch", () => {
  it("falls back to defaults for empty/unknown input", () => {
    expect(parseCheckInSearch({})).toEqual(DEFAULT_CHECK_IN_SEARCH);
    // Unknown/non-string params are ignored, not carried through.
    expect(parseCheckInSearch({ date: 42, q: null })).toEqual(
      DEFAULT_CHECK_IN_SEARCH,
    );
  });

  it("reads the active date and search query", () => {
    expect(parseCheckInSearch({ date: "d1", q: "ana" })).toEqual({
      date: "d1",
      q: "ana",
    });
  });
});
