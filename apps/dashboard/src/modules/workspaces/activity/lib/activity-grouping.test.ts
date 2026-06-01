import { describe, expect, it } from "vitest";
import { groupActivityByPeriod } from "@/modules/workspaces/activity/lib/activity-grouping";
import type { ActivityRowForDisplay } from "@/modules/workspaces/activity/lib/activity-model";

describe("activity grouping", () => {
  it("groups rows into today, yesterday, and earlier buckets in first-seen order", () => {
    const rows: ActivityRowForDisplay[] = [
      row("today", "2026-05-21T08:00:00.000Z"),
      row("yesterday", "2026-05-20T08:00:00.000Z"),
      row("earlier", "2026-05-18T08:00:00.000Z"),
      row("today-2", "2026-05-21T12:00:00.000Z"),
    ];

    expect(
      groupActivityByPeriod(rows, new Date("2026-05-21T13:00:00.000Z")),
    ).toEqual([
      {
        label: "activity.period.today",
        rows: [rows[0], rows[3]],
      },
      {
        label: "activity.period.yesterday",
        rows: [rows[1]],
      },
      {
        label: "activity.period.earlier",
        rows: [rows[2]],
      },
    ]);
  });
});

const row = (id: string, createdAt: string): ActivityRowForDisplay => ({
  id,
  type: "workspace.updated",
  createdAt,
});
