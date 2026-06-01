import { describe, expect, it } from "vitest";
import { parseMembersDrawerRoute } from "@/modules/workspaces/members/lib/parse-member-route";

describe("parseMembersDrawerRoute", () => {
  it("parses optional drawer route segments", () => {
    expect(parseMembersDrawerRoute({})).toEqual({ kind: "list" });
    expect(parseMembersDrawerRoute({ drawerSegment: "mem_1" })).toEqual({
      kind: "member",
      workspaceMembershipId: "mem_1",
      tab: "details",
    });
    expect(
      parseMembersDrawerRoute({
        drawerSegment: "mem_1",
        drawerDetailSegment: "activity",
      }),
    ).toEqual({
      kind: "member",
      workspaceMembershipId: "mem_1",
      tab: "activity",
    });
  });

  it("parses active member detail and activity routes", () => {
    expect(parseMembersDrawerRoute({ workspaceMembershipId: "mem_1" })).toEqual(
      {
        kind: "member",
        workspaceMembershipId: "mem_1",
        tab: "details",
      },
    );
    expect(
      parseMembersDrawerRoute({
        workspaceMembershipId: "mem_1",
        activity: true,
      }),
    ).toEqual({
      kind: "member",
      workspaceMembershipId: "mem_1",
      tab: "activity",
    });
  });

  it("parses pending invitation routes without compound ids", () => {
    expect(parseMembersDrawerRoute({ invitationId: "inv_1" })).toEqual({
      kind: "invitation",
      invitationId: "inv_1",
      tab: "details",
    });
    expect(
      parseMembersDrawerRoute({
        drawerSegment: "invitations",
        drawerDetailSegment: "inv_1",
      }),
    ).toEqual({
      kind: "invitation",
      invitationId: "inv_1",
      tab: "details",
    });
    expect(
      parseMembersDrawerRoute({
        drawerSegment: "invitations",
        drawerDetailSegment: "inv_1",
        drawerTabSegment: "activity",
      }),
    ).toEqual({
      kind: "invitation",
      invitationId: "inv_1",
      tab: "activity",
    });
  });
});
