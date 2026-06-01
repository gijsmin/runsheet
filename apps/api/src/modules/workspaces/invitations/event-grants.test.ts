import { randomUUID } from "node:crypto";
import type {
  Event,
  Repositories,
  Role,
  WorkspaceInvitation,
} from "@runsheet/database";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/core/errors/api-error";
import type { GraphQLContext } from "@/core/graphql/context";
import {
  materializeInvitationEventGrants,
  validateInvitationEventGrants,
} from "./event-grants";

const eventPermissionMock = vi.hoisted(() => vi.fn());
const resolveEventPermissionsMock = vi.hoisted(() => vi.fn());
vi.mock("@/modules/events/helpers/permissions", () => ({
  requireEventPermission: eventPermissionMock,
  resolveEventPermissions: resolveEventPermissionsMock,
}));

const recordEventMembershipGrantedMock = vi.hoisted(() => vi.fn());
vi.mock("@/modules/events/memberships/activity", () => ({
  recordEventMembershipGranted: recordEventMembershipGrantedMock,
}));

const WS_A = randomUUID();
const WS_B = randomUUID();
const ACTOR = randomUUID();
const EVENT_A = randomUUID();
const EVENT_B = randomUUID();
const ROLE_EVENT_SYSTEM = randomUUID();
const ROLE_WORKSPACE = randomUUID();
const ROLE_EVENT_CUSTOM = randomUUID();
const INVITATION_ID = randomUUID();
const WORKSPACE_MEMBERSHIP_ID = randomUUID();
const EVENT_MEMBERSHIP_ID = randomUUID();
const TOKEN_HASH = randomUUID();
const GRANT_AT = new Date("2026-05-16T00:00:00.000Z");

const buildEvent = (overrides: Partial<Event> = {}): Event =>
  ({
    id: EVENT_A,
    workspaceId: WS_A,
    name: "Test Event",
    imageFileId: null,
    description: null,
    location: null,
    timezone: "Europe/Amsterdam",
    status: "active",
    archivedAt: null,
    deletedAt: null,
    createdBy: null,
    updatedBy: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }) as Event;

const buildRole = (overrides: Partial<Role> = {}): Role =>
  ({
    id: ROLE_EVENT_SYSTEM,
    workspaceId: null,
    scope: "event",
    key: "viewer",
    name: "Viewer",
    description: null,
    permissions: [],
    isSystem: true,
    deletedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }) as Role;

type EventStubs = Record<string, Event | null>;
type RoleStubs = Record<string, Role | null>;

const buildRepos = (events: EventStubs, roles: RoleStubs) => {
  const eventMembershipCreate = vi.fn();
  return {
    repos: {
      events: {
        findById: vi.fn(async (id: string) => events[id] ?? null),
      },
      roles: {
        findById: vi.fn(async (id: string) => roles[id] ?? null),
      },
      eventMemberships: {
        create: eventMembershipCreate,
      },
    } as unknown as Repositories,
    eventMembershipCreate,
  };
};

const buildCtx = (repos: Repositories): GraphQLContext =>
  ({ repos }) as unknown as GraphQLContext;

beforeEach(() => {
  eventPermissionMock.mockReset();
  eventPermissionMock.mockResolvedValue({});
  resolveEventPermissionsMock.mockReset();
  resolveEventPermissionsMock.mockResolvedValue(
    new Set(["event.view", "event.members.manage"]),
  );
  recordEventMembershipGrantedMock.mockReset();
  recordEventMembershipGrantedMock.mockResolvedValue(undefined);
});

describe("validateInvitationEventGrants", () => {
  it("returns an empty array for missing grants", async () => {
    const { repos } = buildRepos({}, {});
    const result = await validateInvitationEventGrants(buildCtx(repos), {
      workspaceId: WS_A,
      actorUserId: ACTOR,
      grants: undefined,
      grantedAt: GRANT_AT,
    });
    expect(result).toEqual([]);
  });

  it("returns one validated grant with grantedBy and grantedAt set", async () => {
    const { repos } = buildRepos(
      { [EVENT_A]: buildEvent() },
      { [ROLE_EVENT_SYSTEM]: buildRole() },
    );

    const result = await validateInvitationEventGrants(buildCtx(repos), {
      workspaceId: WS_A,
      actorUserId: ACTOR,
      grants: [{ eventId: EVENT_A, roleId: ROLE_EVENT_SYSTEM }],
      grantedAt: GRANT_AT,
    });

    expect(result).toEqual([
      {
        eventId: EVENT_A,
        roleId: ROLE_EVENT_SYSTEM,
        grantedBy: ACTOR,
        grantedAt: GRANT_AT.toISOString(),
      },
    ]);
    expect(eventPermissionMock).toHaveBeenCalledWith(expect.anything(), {
      workspaceId: WS_A,
      eventId: EVENT_A,
      requiredKey: "event.members.manage",
    });
  });

  it("rejects duplicate (eventId, roleId) pairs", async () => {
    const { repos } = buildRepos(
      { [EVENT_A]: buildEvent() },
      { [ROLE_EVENT_SYSTEM]: buildRole() },
    );

    await expect(
      validateInvitationEventGrants(buildCtx(repos), {
        workspaceId: WS_A,
        actorUserId: ACTOR,
        grants: [
          { eventId: EVENT_A, roleId: ROLE_EVENT_SYSTEM },
          { eventId: EVENT_A, roleId: ROLE_EVENT_SYSTEM },
        ],
        grantedAt: GRANT_AT,
      }),
    ).rejects.toMatchObject({
      code: "INVALID_INPUT",
      message: "Duplicate event grant",
    });
  });

  it("rejects when the event is missing", async () => {
    const { repos } = buildRepos({}, {});

    await expect(
      validateInvitationEventGrants(buildCtx(repos), {
        workspaceId: WS_A,
        actorUserId: ACTOR,
        grants: [{ eventId: EVENT_A, roleId: ROLE_EVENT_SYSTEM }],
        grantedAt: GRANT_AT,
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("rejects when the event is soft-deleted", async () => {
    const { repos } = buildRepos(
      { [EVENT_A]: buildEvent({ deletedAt: new Date() }) },
      { [ROLE_EVENT_SYSTEM]: buildRole() },
    );

    await expect(
      validateInvitationEventGrants(buildCtx(repos), {
        workspaceId: WS_A,
        actorUserId: ACTOR,
        grants: [{ eventId: EVENT_A, roleId: ROLE_EVENT_SYSTEM }],
        grantedAt: GRANT_AT,
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("rejects when the event is archived", async () => {
    const { repos } = buildRepos(
      { [EVENT_A]: buildEvent({ status: "archived" }) },
      { [ROLE_EVENT_SYSTEM]: buildRole() },
    );

    await expect(
      validateInvitationEventGrants(buildCtx(repos), {
        workspaceId: WS_A,
        actorUserId: ACTOR,
        grants: [{ eventId: EVENT_A, roleId: ROLE_EVENT_SYSTEM }],
        grantedAt: GRANT_AT,
      }),
    ).rejects.toMatchObject({
      code: "INVALID_INPUT",
      message: "Event is archived",
    });
  });

  it("rejects when the event is in a different workspace", async () => {
    const { repos } = buildRepos(
      { [EVENT_A]: buildEvent({ workspaceId: WS_B }) },
      { [ROLE_EVENT_SYSTEM]: buildRole() },
    );

    await expect(
      validateInvitationEventGrants(buildCtx(repos), {
        workspaceId: WS_A,
        actorUserId: ACTOR,
        grants: [{ eventId: EVENT_A, roleId: ROLE_EVENT_SYSTEM }],
        grantedAt: GRANT_AT,
      }),
    ).rejects.toMatchObject({
      code: "INVALID_INPUT",
      message: "Event belongs to a different workspace",
    });
  });

  it("propagates FORBIDDEN when the caller lacks event.members.manage", async () => {
    const { repos } = buildRepos(
      { [EVENT_A]: buildEvent() },
      { [ROLE_EVENT_SYSTEM]: buildRole() },
    );
    eventPermissionMock.mockRejectedValueOnce(
      new ApiError("FORBIDDEN", "Missing permission"),
    );

    await expect(
      validateInvitationEventGrants(buildCtx(repos), {
        workspaceId: WS_A,
        actorUserId: ACTOR,
        grants: [{ eventId: EVENT_A, roleId: ROLE_EVENT_SYSTEM }],
        grantedAt: GRANT_AT,
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("rejects when the event role includes permissions the caller does not hold", async () => {
    const { repos } = buildRepos(
      { [EVENT_A]: buildEvent() },
      {
        [ROLE_EVENT_SYSTEM]: buildRole({
          permissions: ["event.view", "event.update"],
        }),
      },
    );
    resolveEventPermissionsMock.mockResolvedValueOnce(
      new Set(["event.view", "event.members.manage"]),
    );

    await expect(
      validateInvitationEventGrants(buildCtx(repos), {
        workspaceId: WS_A,
        actorUserId: ACTOR,
        grants: [{ eventId: EVENT_A, roleId: ROLE_EVENT_SYSTEM }],
        grantedAt: GRANT_AT,
      }),
    ).rejects.toMatchObject({
      code: "FORBIDDEN",
      message: "Cannot grant permissions you do not hold",
    });
  });

  it("rejects when the role is missing", async () => {
    const { repos } = buildRepos({ [EVENT_A]: buildEvent() }, {});

    await expect(
      validateInvitationEventGrants(buildCtx(repos), {
        workspaceId: WS_A,
        actorUserId: ACTOR,
        grants: [{ eventId: EVENT_A, roleId: ROLE_EVENT_SYSTEM }],
        grantedAt: GRANT_AT,
      }),
    ).rejects.toMatchObject({
      code: "INVALID_INPUT",
      message: "Role is not available",
    });
  });

  it("rejects when the role is soft-deleted", async () => {
    const { repos } = buildRepos(
      { [EVENT_A]: buildEvent() },
      { [ROLE_EVENT_SYSTEM]: buildRole({ deletedAt: new Date() }) },
    );

    await expect(
      validateInvitationEventGrants(buildCtx(repos), {
        workspaceId: WS_A,
        actorUserId: ACTOR,
        grants: [{ eventId: EVENT_A, roleId: ROLE_EVENT_SYSTEM }],
        grantedAt: GRANT_AT,
      }),
    ).rejects.toMatchObject({ code: "INVALID_INPUT" });
  });

  it("rejects when the role has workspace scope", async () => {
    const { repos } = buildRepos(
      { [EVENT_A]: buildEvent() },
      {
        [ROLE_WORKSPACE]: buildRole({
          id: ROLE_WORKSPACE,
          scope: "workspace",
          key: null,
          workspaceId: WS_A,
          isSystem: false,
        }),
      },
    );

    await expect(
      validateInvitationEventGrants(buildCtx(repos), {
        workspaceId: WS_A,
        actorUserId: ACTOR,
        grants: [{ eventId: EVENT_A, roleId: ROLE_WORKSPACE }],
        grantedAt: GRANT_AT,
      }),
    ).rejects.toMatchObject({
      code: "INVALID_INPUT",
      message: "Role scope is not event",
    });
  });

  it("rejects a custom event role whose workspace differs from the event", async () => {
    const { repos } = buildRepos(
      { [EVENT_A]: buildEvent() },
      {
        [ROLE_EVENT_CUSTOM]: buildRole({
          id: ROLE_EVENT_CUSTOM,
          workspaceId: WS_B,
          isSystem: false,
          key: null,
        }),
      },
    );

    await expect(
      validateInvitationEventGrants(buildCtx(repos), {
        workspaceId: WS_A,
        actorUserId: ACTOR,
        grants: [{ eventId: EVENT_A, roleId: ROLE_EVENT_CUSTOM }],
        grantedAt: GRANT_AT,
      }),
    ).rejects.toMatchObject({
      code: "INVALID_INPUT",
      message: "Role belongs to a different workspace",
    });
  });
});

describe("materializeInvitationEventGrants", () => {
  const invitation = (
    eventGrants: WorkspaceInvitation["eventGrants"],
  ): WorkspaceInvitation =>
    ({
      id: INVITATION_ID,
      workspaceId: WS_A,
      email: "x@example.com",
      roleId: ROLE_WORKSPACE,
      tokenHash: TOKEN_HASH,
      invitedBy: ACTOR,
      eventGrants,
      expiresAt: new Date(),
      acceptedAt: null,
      acceptedBy: null,
      revokedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    }) as WorkspaceInvitation;

  const grant = (
    overrides: Partial<WorkspaceInvitation["eventGrants"][number]> = {},
  ) => ({
    eventId: EVENT_A,
    roleId: ROLE_EVENT_SYSTEM,
    grantedBy: ACTOR,
    grantedAt: GRANT_AT.toISOString(),
    ...overrides,
  });

  it("no-ops when grants is empty", async () => {
    const { repos, eventMembershipCreate } = buildRepos({}, {});
    await materializeInvitationEventGrants(repos, {
      invitation: invitation([]),
      workspaceMembershipId: WORKSPACE_MEMBERSHIP_ID,
    });
    expect(eventMembershipCreate).not.toHaveBeenCalled();
    expect(recordEventMembershipGrantedMock).not.toHaveBeenCalled();
  });

  it("creates one membership per valid grant and records granted activity", async () => {
    const { repos, eventMembershipCreate } = buildRepos(
      { [EVENT_A]: buildEvent() },
      { [ROLE_EVENT_SYSTEM]: buildRole() },
    );
    eventMembershipCreate.mockResolvedValue({ id: EVENT_MEMBERSHIP_ID });

    await materializeInvitationEventGrants(repos, {
      invitation: invitation([grant()]),
      workspaceMembershipId: WORKSPACE_MEMBERSHIP_ID,
    });

    expect(eventMembershipCreate).toHaveBeenCalledWith({
      workspaceId: WS_A,
      eventId: EVENT_A,
      workspaceMembershipId: WORKSPACE_MEMBERSHIP_ID,
      roleId: ROLE_EVENT_SYSTEM,
      createdBy: ACTOR,
    });
    expect(recordEventMembershipGrantedMock).toHaveBeenCalledTimes(1);
    expect(recordEventMembershipGrantedMock).toHaveBeenCalledWith(repos, {
      workspaceId: WS_A,
      actorUserId: ACTOR,
      eventId: EVENT_A,
      eventMembershipId: EVENT_MEMBERSHIP_ID,
      workspaceMembershipId: WORKSPACE_MEMBERSHIP_ID,
      roleId: ROLE_EVENT_SYSTEM,
    });
  });

  it("deduplicates internal duplicate (eventId, roleId) grants in storage", async () => {
    const { repos, eventMembershipCreate } = buildRepos(
      { [EVENT_A]: buildEvent() },
      { [ROLE_EVENT_SYSTEM]: buildRole() },
    );
    eventMembershipCreate.mockResolvedValue({ id: EVENT_MEMBERSHIP_ID });

    await materializeInvitationEventGrants(repos, {
      invitation: invitation([grant(), grant()]),
      workspaceMembershipId: WORKSPACE_MEMBERSHIP_ID,
    });

    expect(eventMembershipCreate).toHaveBeenCalledTimes(1);
    expect(recordEventMembershipGrantedMock).toHaveBeenCalledTimes(1);
  });

  it("skips silently when the event is missing", async () => {
    const { repos, eventMembershipCreate } = buildRepos(
      {},
      { [ROLE_EVENT_SYSTEM]: buildRole() },
    );
    await materializeInvitationEventGrants(repos, {
      invitation: invitation([grant()]),
      workspaceMembershipId: WORKSPACE_MEMBERSHIP_ID,
    });
    expect(eventMembershipCreate).not.toHaveBeenCalled();
    expect(recordEventMembershipGrantedMock).not.toHaveBeenCalled();
  });

  it("skips silently when the event is soft-deleted", async () => {
    const { repos, eventMembershipCreate } = buildRepos(
      { [EVENT_A]: buildEvent({ deletedAt: new Date() }) },
      { [ROLE_EVENT_SYSTEM]: buildRole() },
    );
    await materializeInvitationEventGrants(repos, {
      invitation: invitation([grant()]),
      workspaceMembershipId: WORKSPACE_MEMBERSHIP_ID,
    });
    expect(eventMembershipCreate).not.toHaveBeenCalled();
    expect(recordEventMembershipGrantedMock).not.toHaveBeenCalled();
  });

  it("skips silently when the event is archived", async () => {
    const { repos, eventMembershipCreate } = buildRepos(
      { [EVENT_A]: buildEvent({ status: "archived" }) },
      { [ROLE_EVENT_SYSTEM]: buildRole() },
    );
    await materializeInvitationEventGrants(repos, {
      invitation: invitation([grant()]),
      workspaceMembershipId: WORKSPACE_MEMBERSHIP_ID,
    });
    expect(eventMembershipCreate).not.toHaveBeenCalled();
    expect(recordEventMembershipGrantedMock).not.toHaveBeenCalled();
  });

  it("skips silently when the event workspace no longer matches the invitation workspace", async () => {
    const { repos, eventMembershipCreate } = buildRepos(
      { [EVENT_A]: buildEvent({ workspaceId: WS_B }) },
      { [ROLE_EVENT_SYSTEM]: buildRole() },
    );
    await materializeInvitationEventGrants(repos, {
      invitation: invitation([grant()]),
      workspaceMembershipId: WORKSPACE_MEMBERSHIP_ID,
    });
    expect(eventMembershipCreate).not.toHaveBeenCalled();
    expect(recordEventMembershipGrantedMock).not.toHaveBeenCalled();
  });

  it("skips silently when the role is missing", async () => {
    const { repos, eventMembershipCreate } = buildRepos(
      { [EVENT_A]: buildEvent() },
      {},
    );
    await materializeInvitationEventGrants(repos, {
      invitation: invitation([grant()]),
      workspaceMembershipId: WORKSPACE_MEMBERSHIP_ID,
    });
    expect(eventMembershipCreate).not.toHaveBeenCalled();
  });

  it("skips silently when the role is soft-deleted", async () => {
    const { repos, eventMembershipCreate } = buildRepos(
      { [EVENT_A]: buildEvent() },
      { [ROLE_EVENT_SYSTEM]: buildRole({ deletedAt: new Date() }) },
    );
    await materializeInvitationEventGrants(repos, {
      invitation: invitation([grant()]),
      workspaceMembershipId: WORKSPACE_MEMBERSHIP_ID,
    });
    expect(eventMembershipCreate).not.toHaveBeenCalled();
  });

  it("skips silently when the role is not event-scoped", async () => {
    const { repos, eventMembershipCreate } = buildRepos(
      { [EVENT_A]: buildEvent() },
      {
        [ROLE_EVENT_SYSTEM]: buildRole({
          scope: "workspace",
          workspaceId: WS_A,
          isSystem: false,
          key: null,
        }),
      },
    );
    await materializeInvitationEventGrants(repos, {
      invitation: invitation([grant()]),
      workspaceMembershipId: WORKSPACE_MEMBERSHIP_ID,
    });
    expect(eventMembershipCreate).not.toHaveBeenCalled();
  });

  it("skips silently when a custom role's workspace differs from the event's", async () => {
    const { repos, eventMembershipCreate } = buildRepos(
      { [EVENT_A]: buildEvent() },
      {
        [ROLE_EVENT_SYSTEM]: buildRole({
          workspaceId: WS_B,
          isSystem: false,
          key: null,
        }),
      },
    );
    await materializeInvitationEventGrants(repos, {
      invitation: invitation([grant()]),
      workspaceMembershipId: WORKSPACE_MEMBERSHIP_ID,
    });
    expect(eventMembershipCreate).not.toHaveBeenCalled();
  });

  it("swallows unique violations without recording duplicate activity", async () => {
    const { repos, eventMembershipCreate } = buildRepos(
      { [EVENT_A]: buildEvent() },
      { [ROLE_EVENT_SYSTEM]: buildRole() },
    );
    eventMembershipCreate.mockRejectedValueOnce({ code: "23505" });

    await expect(
      materializeInvitationEventGrants(repos, {
        invitation: invitation([grant()]),
        workspaceMembershipId: WORKSPACE_MEMBERSHIP_ID,
      }),
    ).resolves.toBeUndefined();

    expect(recordEventMembershipGrantedMock).not.toHaveBeenCalled();
  });

  it("rethrows non-unique errors from event_memberships.create", async () => {
    const { repos, eventMembershipCreate } = buildRepos(
      { [EVENT_A]: buildEvent() },
      { [ROLE_EVENT_SYSTEM]: buildRole() },
    );
    const boom = new Error("db down");
    eventMembershipCreate.mockRejectedValueOnce(boom);

    await expect(
      materializeInvitationEventGrants(repos, {
        invitation: invitation([grant()]),
        workspaceMembershipId: WORKSPACE_MEMBERSHIP_ID,
      }),
    ).rejects.toBe(boom);
    expect(recordEventMembershipGrantedMock).not.toHaveBeenCalled();
  });

  it("processes multiple grants and continues after an idempotent skip", async () => {
    const grantTwoEvent = EVENT_B;
    const { repos, eventMembershipCreate } = buildRepos(
      {
        [EVENT_A]: buildEvent(),
        [grantTwoEvent]: buildEvent({ id: grantTwoEvent }),
      },
      { [ROLE_EVENT_SYSTEM]: buildRole() },
    );
    eventMembershipCreate
      .mockRejectedValueOnce({ code: "23505" })
      .mockResolvedValueOnce({ id: randomUUID() });

    await materializeInvitationEventGrants(repos, {
      invitation: invitation([grant(), grant({ eventId: grantTwoEvent })]),
      workspaceMembershipId: WORKSPACE_MEMBERSHIP_ID,
    });

    expect(eventMembershipCreate).toHaveBeenCalledTimes(2);
    expect(recordEventMembershipGrantedMock).toHaveBeenCalledTimes(1);
    expect(recordEventMembershipGrantedMock).toHaveBeenCalledWith(
      repos,
      expect.objectContaining({ eventId: grantTwoEvent }),
    );
  });
});
