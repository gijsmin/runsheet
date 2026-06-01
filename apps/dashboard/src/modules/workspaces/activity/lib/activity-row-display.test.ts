import { describe, expect, it } from "vitest";
import type { ActivityDetailItem } from "@/modules/workspaces/activity/lib/activity-feed";
import {
  activityDetailKey,
  activityIconToneClassName,
  formatActivityTimestamp,
} from "@/modules/workspaces/activity/lib/activity-row-display";

describe("activity row display helpers", () => {
  it("builds stable detail keys from detail content and position", () => {
    const transition: ActivityDetailItem = {
      kind: "transition",
      from: "Draft",
      to: "Published",
    };
    const permission: ActivityDetailItem = {
      kind: "permission",
      label: "billing.read",
      tone: "removed",
    };

    expect(activityDetailKey(transition, 2)).toBe(
      "transition:2:Draft:Published",
    );
    expect(activityDetailKey(permission, 0)).toBe("permission:0:billing.read");
  });

  it("maps formatted activity tones to icon surface classes", () => {
    expect(activityIconToneClassName("green")).toBe(
      "bg-status-green-soft text-status-green-fg",
    );
    expect(activityIconToneClassName("blue")).toBe(
      "bg-primary/10 text-primary",
    );
  });

  it("formats activity timestamps using the dashboard activity display format", () => {
    expect(formatActivityTimestamp("2026-05-15T08:05:00", true)).toBe("08:05");
    expect(formatActivityTimestamp("2026-05-15T08:05:00", false)).toBe(
      "May 15, 08:05",
    );
  });
});
