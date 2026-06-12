import { describe, expect, it } from "vitest";
import type { ActivityDetailItem } from "@/modules/activity/lib/activity-feed";
import {
  activityDensityClasses,
  activityDensityHidesContext,
  activityDetailKey,
  activityIconToneClassName,
  formatActivityTimestamp,
} from "@/modules/activity/lib/activity-row-display";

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

describe("activity row density", () => {
  it("shrinks the icon badge as density increases", () => {
    expect(activityDensityClasses("default").iconBadge).toContain("size-7");
    expect(activityDensityClasses("scoped").iconBadge).toContain("size-6");
    expect(activityDensityClasses("compact").iconBadge).toContain("size-5");
  });

  it("tightens the row padding as density increases", () => {
    expect(activityDensityClasses("default").row).toContain("py-3");
    expect(activityDensityClasses("scoped").row).toContain("py-2.5");
    expect(activityDensityClasses("compact").row).toContain("py-2");
  });

  it("keeps the default layout byte-identical to the workspace feed", () => {
    expect(activityDensityClasses("default").row).toBe(
      "grid grid-cols-[30px_minmax(0,1fr)] gap-2.5 px-4 py-3 md:grid-cols-[30px_minmax(0,1fr)_auto]",
    );
  });

  it("hides redundant context chips for scoped + compact, not default", () => {
    expect(activityDensityHidesContext("default")).toBe(false);
    expect(activityDensityHidesContext("scoped")).toBe(true);
    expect(activityDensityHidesContext("compact")).toBe(true);
  });
});
