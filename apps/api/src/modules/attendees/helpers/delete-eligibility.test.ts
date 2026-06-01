import { describe, expect, it } from "vitest";
import { isAttendeeSoftDeletable } from "./delete-eligibility";

/**
 * Pins the soft-delete eligibility rule (spec 0029 §State Transitions): deletion
 * is allowed only at the zero/zero boundary; any non-creation activity OR any
 * active assigned item forces the Decline path instead.
 */
describe("isAttendeeSoftDeletable", () => {
  it("allows deletion with no history and no assigned items", () => {
    expect(
      isAttendeeSoftDeletable({
        nonCreationActivityCount: 0,
        activeAssignedItemCount: 0,
      }),
    ).toBe(true);
  });

  it("blocks deletion when non-creation activity exists", () => {
    expect(
      isAttendeeSoftDeletable({
        nonCreationActivityCount: 1,
        activeAssignedItemCount: 0,
      }),
    ).toBe(false);
  });

  it("blocks deletion when an active assigned item exists", () => {
    expect(
      isAttendeeSoftDeletable({
        nonCreationActivityCount: 0,
        activeAssignedItemCount: 1,
      }),
    ).toBe(false);
  });

  it("blocks deletion when both history and assigned items exist", () => {
    expect(
      isAttendeeSoftDeletable({
        nonCreationActivityCount: 4,
        activeAssignedItemCount: 2,
      }),
    ).toBe(false);
  });
});
