import { describe, expect, it } from "vitest";
import { toggleWorkspaceActivityFilterValue } from "@/modules/activity/lib/activity-filter-controls";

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
