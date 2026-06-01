import { randomUUID } from "node:crypto";
import type { Repositories } from "@runsheet/database";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  recordWorkspaceMemberLeft,
  recordWorkspaceMemberRoleChanged,
  recordWorkspaceOwnershipTransferred,
} from "./activity";

const insertActivity = vi.fn();
const repos = {
  activityLog: {
    insert: insertActivity,
  },
} as unknown as Repositories;

const WORKSPACE_ID = randomUUID();
const ACTOR_USER_ID = randomUUID();
const PREVIOUS_OWNER_MEMBERSHIP_ID = randomUUID();
const NEW_OWNER_MEMBERSHIP_ID = randomUUID();
const OWNER_ROLE_ID = randomUUID();
const ADMIN_ROLE_ID = randomUUID();
const VIEWER_ROLE_ID = randomUUID();

beforeEach(() => {
  insertActivity.mockReset();
  insertActivity.mockResolvedValue(undefined);
});

describe("workspace member activity helpers", () => {
  it("records member-left metadata without sensitive keys", async () => {
    await recordWorkspaceMemberLeft(repos, {
      workspaceId: WORKSPACE_ID,
      actorUserId: ACTOR_USER_ID,
      memberId: PREVIOUS_OWNER_MEMBERSHIP_ID,
      cascadedEventMembershipsCount: 2,
      summary: "Tester left the workspace",
    });

    expect(insertActivity).toHaveBeenCalledTimes(1);
    expect(insertActivity).toHaveBeenCalledWith({
      workspaceId: WORKSPACE_ID,
      eventId: null,
      actorType: "user",
      actorUserId: ACTOR_USER_ID,
      actorLabel: null,
      type: "workspace.member_left",
      summary: "Tester left the workspace",
      targetType: "workspace_member",
      targetId: PREVIOUS_OWNER_MEMBERSHIP_ID,
      metadata: {
        cascaded_event_memberships: 2,
      },
    });
    expect(
      JSON.stringify(insertActivity.mock.calls[0]?.[0].metadata),
    ).not.toMatch(/token|hash|password|secret|url|storage/i);
  });

  it("records ownership-transfer metadata with the exact documented keys", async () => {
    await recordWorkspaceOwnershipTransferred(repos, {
      workspaceId: WORKSPACE_ID,
      actorUserId: ACTOR_USER_ID,
      fromMembershipId: PREVIOUS_OWNER_MEMBERSHIP_ID,
      toMembershipId: NEW_OWNER_MEMBERSHIP_ID,
      demotedToRoleId: ADMIN_ROLE_ID,
      summary: "Tester transferred ownership to Recipient and became Admin",
    });

    expect(insertActivity).toHaveBeenCalledTimes(1);
    const activity = insertActivity.mock.calls[0]?.[0];
    expect(activity).toMatchObject({
      workspaceId: WORKSPACE_ID,
      eventId: null,
      actorType: "user",
      actorUserId: ACTOR_USER_ID,
      type: "workspace.ownership_transferred",
      summary: "Tester transferred ownership to Recipient and became Admin",
      targetType: "workspace",
      targetId: WORKSPACE_ID,
      metadata: {
        from_membership_id: PREVIOUS_OWNER_MEMBERSHIP_ID,
        to_membership_id: NEW_OWNER_MEMBERSHIP_ID,
        demoted_to_role_id: ADMIN_ROLE_ID,
      },
    });
    expect(Object.keys(activity.metadata)).toEqual([
      "from_membership_id",
      "to_membership_id",
      "demoted_to_role_id",
    ]);
    expect(JSON.stringify(activity.metadata)).not.toMatch(
      /token|hash|password|secret|url|storage/i,
    );
  });

  it("records role-change metadata as a role_id from/to delta", async () => {
    await recordWorkspaceMemberRoleChanged(repos, {
      workspaceId: WORKSPACE_ID,
      actorUserId: ACTOR_USER_ID,
      memberId: NEW_OWNER_MEMBERSHIP_ID,
      previousRoleId: VIEWER_ROLE_ID,
      newRoleId: OWNER_ROLE_ID,
    });

    expect(insertActivity).toHaveBeenCalledTimes(1);
    expect(insertActivity.mock.calls[0]?.[0]).toMatchObject({
      type: "workspace.member_role_changed",
      targetType: "workspace_member",
      targetId: NEW_OWNER_MEMBERSHIP_ID,
      metadata: {
        role_id: {
          from: VIEWER_ROLE_ID,
          to: OWNER_ROLE_ID,
        },
      },
    });
  });
});
