import { describe, expect, it } from "vitest";
import { describeWorkspaceFeedWhereClauses } from "./workspace-feed-query";

describe("workspace feed query builder", () => {
  it("builds workspace-only visibility when no event ids are accessible", () => {
    expect(
      describeWorkspaceFeedWhereClauses({
        filter: {},
        includeAllWorkspaceEvents: false,
        accessibleEventIds: [],
        cursor: null,
      }),
    ).toEqual(["workspace_id", "workspace_or_no_event_access"]);
  });

  it("builds explicit event-id visibility and filter clauses", () => {
    expect(
      describeWorkspaceFeedWhereClauses({
        filter: {
          actorUserIds: ["actor-a"],
          types: ["workspace.updated"],
          since: new Date("2026-05-01T00:00:00.000Z"),
          until: new Date("2026-06-01T00:00:00.000Z"),
        },
        includeAllWorkspaceEvents: false,
        accessibleEventIds: ["event-a"],
        cursor: {
          createdAt: new Date("2026-05-15T00:00:00.000Z"),
          id: "activity-a",
        },
      }),
    ).toEqual([
      "workspace_id",
      "workspace_or_accessible_events",
      "actor_user_id_in",
      "type_in",
      "created_at_since",
      "created_at_until",
      "created_at_id_cursor",
    ]);
  });

  it("omits event visibility narrowing when all workspace events are visible", () => {
    expect(
      describeWorkspaceFeedWhereClauses({
        filter: { actorUserIds: [] },
        includeAllWorkspaceEvents: true,
        accessibleEventIds: [],
        cursor: null,
      }),
    ).toEqual(["workspace_id", "actor_user_id_empty"]);
  });
});
