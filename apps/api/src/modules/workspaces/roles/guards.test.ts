import { describe, expect, it } from "vitest";
import { getRoleDeletionBlocker } from "./guards";

const WORKSPACE_ROLE = {
  isSystem: false,
  scope: "workspace",
  workspaceId: "workspace-1",
} as const;

const EVENT_ROLE = {
  isSystem: false,
  scope: "event",
  workspaceId: "workspace-1",
} as const;

describe("getRoleDeletionBlocker", () => {
  it("blocks system roles", () => {
    expect(
      getRoleDeletionBlocker({
        role: { ...WORKSPACE_ROLE, isSystem: true },
      }),
    ).toMatchObject({ code: "FORBIDDEN" });
  });

  it("blocks custom workspace roles without a workspace id", () => {
    expect(
      getRoleDeletionBlocker({
        role: { ...WORKSPACE_ROLE, workspaceId: null },
      }),
    ).toMatchObject({ code: "INTERNAL_SERVER_ERROR" });
  });

  it("blocks custom workspace roles assigned to active members", () => {
    expect(
      getRoleDeletionBlocker({
        role: WORKSPACE_ROLE,
        activeWorkspaceMemberCount: 1,
      }),
    ).toMatchObject({ code: "CONFLICT" });
  });

  it("blocks custom workspace roles referenced by active invitations", () => {
    expect(
      getRoleDeletionBlocker({
        role: WORKSPACE_ROLE,
        activeInvitationCount: 1,
      }),
    ).toMatchObject({ code: "CONFLICT" });
  });

  it("blocks custom event roles assigned to event members", () => {
    expect(
      getRoleDeletionBlocker({
        role: EVENT_ROLE,
        hasEventMember: true,
      }),
    ).toMatchObject({ code: "CONFLICT" });
  });

  it("blocks custom event roles referenced by pending invitation grants", () => {
    expect(
      getRoleDeletionBlocker({
        role: EVENT_ROLE,
        hasPendingInvitationEventGrant: true,
      }),
    ).toMatchObject({ code: "CONFLICT" });
  });

  it("blocks unknown role scopes defensively", () => {
    expect(
      getRoleDeletionBlocker({
        role: { ...WORKSPACE_ROLE, scope: "unknown" },
      }),
    ).toMatchObject({ code: "INTERNAL_SERVER_ERROR" });
  });

  it("allows unreferenced custom workspace and event roles", () => {
    expect(getRoleDeletionBlocker({ role: WORKSPACE_ROLE })).toBeNull();
    expect(getRoleDeletionBlocker({ role: EVENT_ROLE })).toBeNull();
  });
});
