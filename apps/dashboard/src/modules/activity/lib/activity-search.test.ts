import { describe, expect, it } from "vitest";
import {
  buildWorkspaceActivityVariables,
  DEFAULT_WORKSPACE_ACTIVITY_SEARCH,
  hasInvalidWorkspaceActivityDateRange,
  normalizeWorkspaceActivityRouteSearch,
  parseWorkspaceActivitySearch,
  serializeWorkspaceActivitySearch,
} from "./activity-search";

describe("workspace activity search helpers", () => {
  it("keeps default route search params out of the URL", () => {
    expect(normalizeWorkspaceActivityRouteSearch({})).toEqual({});
    expect(
      normalizeWorkspaceActivityRouteSearch({
        actorUserIds: "[]",
        types: "[]",
        sinceDate: "",
        untilDate: "",
        includeEventScoped: "false",
      }),
    ).toEqual({});
  });

  it("normalizes route search params to the compact public URL shape", () => {
    expect(
      normalizeWorkspaceActivityRouteSearch({
        types: "not-a-filter,member_changes",
        actors: "user-1,user-1",
        since: "2026-05-01",
        until: "2026-05-31",
        events: "1",
      }),
    ).toEqual({
      types: "member_changes",
      actors: "user-1",
      since: "2026-05-01",
      until: "2026-05-31",
      events: "1",
    });
  });

  it("parses compact URL params into filter state", () => {
    expect(
      parseWorkspaceActivitySearch({
        types: "member_changes,role_changes",
        actors: "user-1,user-2",
        since: "2026-05-01",
        until: "2026-05-31",
        events: "1",
      }),
    ).toEqual({
      actorUserIds: ["user-1", "user-2"],
      types: ["member_changes", "role_changes"],
      sinceDate: "2026-05-01",
      untilDate: "2026-05-31",
      includeEventScoped: true,
    });
  });

  it("coerces invalid URL params to safe defaults", () => {
    expect(
      parseWorkspaceActivitySearch({
        types: "not-a-filter,member_changes",
        actors: " ,user-1,,user-1",
        since: "05/01/2026",
        until: "2026-13-31",
        events: "true",
      }),
    ).toEqual({
      ...DEFAULT_WORKSPACE_ACTIVITY_SEARCH,
      actorUserIds: ["user-1"],
      types: ["member_changes"],
    });
  });

  it("serializes defaults out of the URL and preserves active filters", () => {
    expect(
      serializeWorkspaceActivitySearch(DEFAULT_WORKSPACE_ACTIVITY_SEARCH),
    ).toEqual({});
    expect(
      serializeWorkspaceActivitySearch({
        actorUserIds: ["user-1"],
        types: ["member_changes"],
        sinceDate: "2026-05-01",
        untilDate: "2026-05-31",
        includeEventScoped: true,
      }),
    ).toEqual({
      actors: "user-1",
      types: "member_changes",
      since: "2026-05-01",
      until: "2026-05-31",
      events: "1",
    });
  });

  it("builds GraphQL variables including the event-scoped toggle", () => {
    expect(
      buildWorkspaceActivityVariables({
        workspaceId: "workspace-1",
        first: 25,
        filters: {
          ...DEFAULT_WORKSPACE_ACTIVITY_SEARCH,
          types: ["member_changes"],
          includeEventScoped: true,
        },
      }),
    ).toEqual({
      workspaceId: "workspace-1",
      first: 25,
      after: null,
      filter: {
        includeEventScoped: true,
        types: [
          "workspace.member_invited",
          "workspace.invitation_revoked",
          "workspace.member_joined",
          "workspace.member_role_changed",
          "workspace.member_removed",
          "workspace.member_left",
          "workspace.ownership_transferred",
          "event.membership_granted",
          "event.membership_revoked",
        ],
      },
    });
  });

  it("detects invalid date ranges before querying", () => {
    expect(
      hasInvalidWorkspaceActivityDateRange({
        ...DEFAULT_WORKSPACE_ACTIVITY_SEARCH,
        sinceDate: "2026-05-31",
        untilDate: "2026-05-01",
      }),
    ).toBe(true);
    expect(
      hasInvalidWorkspaceActivityDateRange({
        ...DEFAULT_WORKSPACE_ACTIVITY_SEARCH,
        sinceDate: "2026-05-01",
        untilDate: "2026-05-31",
      }),
    ).toBe(false);
  });
});
