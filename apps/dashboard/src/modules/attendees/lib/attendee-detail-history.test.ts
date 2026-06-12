import { describe, expect, it } from "vitest";
import { activityTypeLabel } from "@/modules/workspaces/activity/lib/activity-type-display";
import {
  type ActivityHistorySource,
  historyDotForType,
  mapAttendeeActivityToHistory,
} from "./attendee-detail-history";

const node = (over: Partial<ActivityHistorySource>): ActivityHistorySource => ({
  id: over.id ?? "a1",
  type: over.type ?? "attendee.created",
  summary: over.summary ?? "Something happened",
  createdAt: over.createdAt ?? "2026-03-12T14:32:00.000Z",
});

describe("mapAttendeeActivityToHistory", () => {
  it("maps id, summary segment, and formatted timestamp", () => {
    const [entry] = mapAttendeeActivityToHistory(
      [node({ id: "x", summary: "Confirmation email sent" })],
      "UTC",
    );
    expect(entry).toMatchObject({
      id: "x",
      segments: [{ text: "Confirmation email sent" }],
      when: "Mar 12, 14:32",
    });
  });

  it("returns an empty timeline for no activity", () => {
    expect(mapAttendeeActivityToHistory([], "UTC")).toEqual([]);
  });

  it("falls back to the activity-type label when summary is blank", () => {
    const [entry] = mapAttendeeActivityToHistory(
      [node({ type: "attendee.remark_added", summary: "  " })],
      "UTC",
    );
    expect(entry?.segments).toEqual([
      { text: activityTypeLabel("attendee.remark_added") },
    ]);
  });
});

describe("historyDotForType", () => {
  it("greens approvals/issuance", () => {
    expect(historyDotForType("attendee.approved")).toBe("green");
    expect(historyDotForType("assigned_item.issued")).toBe("green");
  });

  it("indigos assignment/creation activity", () => {
    expect(historyDotForType("assigned_item.assigned")).toBe("indigo");
    expect(historyDotForType("attendee.remark_added")).toBe("indigo");
  });

  it("defaults to neutral", () => {
    expect(historyDotForType("attendee.declined")).toBe("neutral");
    expect(historyDotForType("workspace.something_else")).toBe("neutral");
  });
});
