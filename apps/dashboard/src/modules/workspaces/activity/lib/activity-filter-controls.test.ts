import { describe, expect, it } from "vitest";
import {
  splitWorkspaceActivityFilterChipLabel,
  toggleWorkspaceActivityFilterValue,
} from "@/modules/workspaces/activity/lib/activity-filter-controls";

describe("toggleWorkspaceActivityFilterValue", () => {
  it("adds absent values and removes present values", () => {
    expect(toggleWorkspaceActivityFilterValue(["event"], "member")).toEqual([
      "event",
      "member",
    ]);
    expect(
      toggleWorkspaceActivityFilterValue(["event", "member"], "event"),
    ).toEqual(["member"]);
  });
});

describe("splitWorkspaceActivityFilterChipLabel", () => {
  it("splits prefix/value labels and falls back when no separator exists", () => {
    expect(
      splitWorkspaceActivityFilterChipLabel("Actor: Ada", "Filter"),
    ).toEqual({
      prefix: "Actor",
      value: "Ada",
    });
    expect(splitWorkspaceActivityFilterChipLabel("Ada", "Filter")).toEqual({
      prefix: "Filter",
      value: "Ada",
    });
  });
});
