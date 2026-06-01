import { randomUUID } from "node:crypto";
import type { Repositories } from "@runsheet/database";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { recordWorkspaceMemberInvited } from "./activity";

const insertActivity = vi.fn();
const repos = {
  activityLog: {
    insert: insertActivity,
  },
} as unknown as Repositories;

const WORKSPACE_ID = randomUUID();
const ACTOR_USER_ID = randomUUID();
const INVITATION_ID = randomUUID();
const WORKSPACE_ROLE_ID = randomUUID();
const EVENT_A = randomUUID();
const EVENT_B = randomUUID();
const EVENT_M = randomUUID();
const EVENT_Z = randomUUID();
const EVENT_ROLE_A = randomUUID();
const EVENT_ROLE_B = randomUUID();
const EVENT_ROLE_M = randomUUID();
const EVENT_ROLE_Z = randomUUID();

beforeEach(() => {
  insertActivity.mockReset();
  insertActivity.mockResolvedValue(undefined);
});

describe("recordWorkspaceMemberInvited", () => {
  const baseArgs = {
    workspaceId: WORKSPACE_ID,
    actorUserId: ACTOR_USER_ID,
    invitationId: INVITATION_ID,
    invitedEmail: "invitee@example.com",
    roleId: WORKSPACE_ROLE_ID,
    expiresAt: new Date("2026-05-30T00:00:00.000Z"),
  };

  it("omits event_grants when none are provided", async () => {
    await recordWorkspaceMemberInvited(repos, baseArgs);
    expect(insertActivity).toHaveBeenCalledTimes(1);
    const metadata = insertActivity.mock.calls[0]?.[0].metadata;
    expect(metadata).toEqual({
      email: "invitee@example.com",
      role_id: WORKSPACE_ROLE_ID,
      expires_at: "2026-05-30T00:00:00.000Z",
    });
    expect(metadata).not.toHaveProperty("event_grants");
  });

  it("omits event_grants when the array is empty", async () => {
    await recordWorkspaceMemberInvited(repos, { ...baseArgs, eventGrants: [] });
    const metadata = insertActivity.mock.calls[0]?.[0].metadata;
    expect(metadata).not.toHaveProperty("event_grants");
  });

  it("includes event_grants when non-empty, mapping to { event_id, role_id }", async () => {
    await recordWorkspaceMemberInvited(repos, {
      ...baseArgs,
      eventGrants: [
        { eventId: EVENT_A, roleId: EVENT_ROLE_A },
        { eventId: EVENT_B, roleId: EVENT_ROLE_B },
      ],
    });

    const metadata = insertActivity.mock.calls[0]?.[0].metadata;
    expect(metadata).toEqual({
      email: "invitee@example.com",
      role_id: WORKSPACE_ROLE_ID,
      expires_at: "2026-05-30T00:00:00.000Z",
      event_grants: [
        { event_id: EVENT_A, role_id: EVENT_ROLE_A },
        { event_id: EVENT_B, role_id: EVENT_ROLE_B },
      ],
    });
  });

  it("preserves input order in event_grants", async () => {
    await recordWorkspaceMemberInvited(repos, {
      ...baseArgs,
      eventGrants: [
        { eventId: EVENT_Z, roleId: EVENT_ROLE_Z },
        { eventId: EVENT_A, roleId: EVENT_ROLE_A },
        { eventId: EVENT_M, roleId: EVENT_ROLE_M },
      ],
    });
    const metadata = insertActivity.mock.calls[0]?.[0].metadata;
    expect(metadata.event_grants).toEqual([
      { event_id: EVENT_Z, role_id: EVENT_ROLE_Z },
      { event_id: EVENT_A, role_id: EVENT_ROLE_A },
      { event_id: EVENT_M, role_id: EVENT_ROLE_M },
    ]);
  });

  it("never propagates camelCase keys or extra fields like grantedBy/grantedAt", async () => {
    await recordWorkspaceMemberInvited(repos, {
      ...baseArgs,
      eventGrants: [{ eventId: EVENT_A, roleId: EVENT_ROLE_A }],
    });
    const metadata = insertActivity.mock.calls[0]?.[0].metadata;
    const entry = metadata.event_grants[0];
    expect(Object.keys(entry)).toEqual(["event_id", "role_id"]);
    expect(entry).not.toHaveProperty("eventId");
    expect(entry).not.toHaveProperty("grantedBy");
    expect(entry).not.toHaveProperty("grantedAt");
  });

  it("never includes a token or hash in metadata", async () => {
    await recordWorkspaceMemberInvited(repos, {
      ...baseArgs,
      eventGrants: [{ eventId: EVENT_A, roleId: EVENT_ROLE_A }],
    });
    const metadata = insertActivity.mock.calls[0]?.[0].metadata;
    expect(JSON.stringify(metadata)).not.toMatch(/token|hash/i);
  });
});
