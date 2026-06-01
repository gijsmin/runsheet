import { describe, expect, it } from "vitest";
import {
  dateSelectionReducer,
  getAppliesToSummaryModel,
} from "./applies-to-helpers";

describe("applies-to helpers", () => {
  it("models applies-to summaries", () => {
    expect(
      getAppliesToSummaryModel({
        appliesToMode: "NOT_DATE_SPECIFIC",
        dates: [],
      }),
    ).toEqual({ kind: "all_dates" });
    expect(
      getAppliesToSummaryModel({
        appliesToMode: "SPECIFIC_DATES",
        dates: [{ id: "date-1", name: "Opening night" }],
      }),
    ).toEqual({
      kind: "specific_dates",
      count: 1,
      names: ["Opening night"],
    });
  });

  it("deduplicates and toggles date selections", () => {
    expect(dateSelectionReducer(["a"], { type: "toggle", id: "b" })).toEqual([
      "a",
      "b",
    ]);
    expect(
      dateSelectionReducer(["a", "b"], { type: "toggle", id: "a" }),
    ).toEqual(["b"]);
    expect(
      dateSelectionReducer(["a"], { type: "set", ids: ["a", "a", "b"] }),
    ).toEqual(["a", "b"]);
  });
});
