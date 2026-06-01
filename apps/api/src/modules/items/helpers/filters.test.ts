import { describe, expect, it } from "vitest";
import { toItemRepoFilter } from "./filters";

describe("toItemRepoFilter", () => {
  it("defaults to active non-deleted items", () => {
    expect(toItemRepoFilter(undefined)).toEqual({
      includeDeleted: false,
      includeArchived: false,
      status: "active",
    });
  });

  it("allows archived rows through includeArchived or status", () => {
    expect(toItemRepoFilter({ includeArchived: true })).toEqual({
      includeDeleted: false,
      includeArchived: true,
    });
    expect(toItemRepoFilter({ status: "ARCHIVED" })).toEqual({
      includeDeleted: false,
      includeArchived: false,
      status: "archived",
    });
    expect(
      toItemRepoFilter({ status: "ARCHIVED", includeArchived: true }),
    ).toEqual({
      includeDeleted: false,
      includeArchived: true,
      status: "archived",
    });
  });
});
