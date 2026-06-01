import { describe, expect, it } from "vitest";
import {
  getGuestlistTargetingSummaryModel,
  guestlistTargetingReducer,
} from "./guestlist-targeting";

describe("guestlist targeting helpers", () => {
  it("models guestlist targeting summaries", () => {
    expect(getGuestlistTargetingSummaryModel([])).toEqual({
      kind: "all_guestlists",
    });
    expect(
      getGuestlistTargetingSummaryModel([{ id: "g1", name: "VIP" }]),
    ).toEqual({
      kind: "selected_guestlists",
      count: 1,
      names: ["VIP"],
    });
  });

  it("clears guestlist targeting to all guestlists", () => {
    expect(guestlistTargetingReducer(["a", "b"], { type: "clear" })).toEqual(
      [],
    );
  });
});
