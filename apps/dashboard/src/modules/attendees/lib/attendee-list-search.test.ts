import { describe, expect, it } from "vitest";
import {
  DEFAULT_ATTENDEE_LIST_SEARCH,
  isAttendeeListFiltered,
  parseAttendeeListSearch,
} from "./attendee-list-search";

describe("parseAttendeeListSearch", () => {
  it("returns the defaults for empty params", () => {
    expect(parseAttendeeListSearch({})).toEqual(DEFAULT_ATTENDEE_LIST_SEARCH);
  });

  it("reads the canonical params", () => {
    expect(
      parseAttendeeListSearch({ search: "lina", status: "APPROVED" }),
    ).toEqual({ search: "lina", status: "APPROVED" });
  });

  it("falls back to the q alias", () => {
    expect(parseAttendeeListSearch({ q: "marcus" })).toEqual({
      search: "marcus",
      status: "all",
    });
  });

  it("prefers the canonical key over its alias", () => {
    expect(
      parseAttendeeListSearch({ search: "canonical", q: "alias" }).search,
    ).toBe("canonical");
  });

  it("falls back to `all` for an unknown status", () => {
    expect(parseAttendeeListSearch({ status: "BOGUS" }).status).toBe("all");
  });

  it("ignores non-string param values", () => {
    expect(parseAttendeeListSearch({ search: 42 })).toEqual(
      DEFAULT_ATTENDEE_LIST_SEARCH,
    );
  });
});

describe("isAttendeeListFiltered", () => {
  it("is false for the default state", () => {
    expect(isAttendeeListFiltered(DEFAULT_ATTENDEE_LIST_SEARCH)).toBe(false);
  });

  it("is false for a whitespace-only search", () => {
    expect(
      isAttendeeListFiltered({
        ...DEFAULT_ATTENDEE_LIST_SEARCH,
        search: "   ",
      }),
    ).toBe(false);
  });

  it("is true when a search term is set", () => {
    expect(
      isAttendeeListFiltered({ ...DEFAULT_ATTENDEE_LIST_SEARCH, search: "x" }),
    ).toBe(true);
  });

  it("is true when a status facet is set", () => {
    expect(
      isAttendeeListFiltered({
        ...DEFAULT_ATTENDEE_LIST_SEARCH,
        status: "PENDING",
      }),
    ).toBe(true);
  });
});
