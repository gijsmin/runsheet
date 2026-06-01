import { describe, expect, it } from "vitest";
import {
  filterMemberActivityRows,
  getUniqueActivityEvents,
  groupMemberActivityRows,
} from "@/modules/workspaces/members/lib/member-activity";

const rows = [
  activity("today", "workspace.member_role_changed", "2026-05-15T08:00:00Z", {
    actorLabel: "Admin User",
    summary: "Changed role",
  }),
  activity("yesterday", "event.membership_granted", "2026-05-14T08:00:00Z", {
    eventId: "event_1",
    event: { id: "event_1", name: "Northside" },
  }),
  activity("earlier", "workspace.member_joined", "2026-05-10T08:00:00Z", {
    actorUser: { email: "viewer@example.com" },
  }),
];

describe("member activity helpers", () => {
  it("filters by search, event, and type", () => {
    expect(
      filterMemberActivityRows(rows, {
        search: "admin",
        eventId: "all",
        type: "all",
      }).map((row) => row.id),
    ).toEqual(["today"]);
    expect(
      filterMemberActivityRows(rows, {
        search: "",
        eventId: "event_1",
        type: "event.membership_granted",
      }).map((row) => row.id),
    ).toEqual(["yesterday"]);
  });

  it("groups rows into today, yesterday, and earlier buckets", () => {
    expect(
      groupMemberActivityRows(rows, new Date("2026-05-15T12:00:00")).map(
        (group) => [group.label, group.rows.map((row) => row.id)],
      ),
    ).toEqual([
      ["activity.period.today", ["today"]],
      ["activity.period.yesterday", ["yesterday"]],
      ["activity.period.earlier", ["earlier"]],
    ]);
  });

  it("deduplicates activity event filter options", () => {
    expect(
      getUniqueActivityEvents([
        ...rows,
        activity(
          "duplicate",
          "event.membership_revoked",
          "2026-05-15T09:00:00Z",
          {
            eventId: "event_1",
            event: { id: "event_1", name: "Northside renamed" },
          },
        ),
      ]),
    ).toEqual([{ id: "event_1", name: "Northside renamed" }]);
  });
});

function activity(
  id: string,
  type: string,
  createdAt: string,
  overrides: Record<string, unknown> = {},
) {
  return {
    id,
    type,
    createdAt,
    ...overrides,
  };
}
