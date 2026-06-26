import type { Attendee } from "@runsheet/database";
import { describe, expect, it, vi } from "vitest";
import { resolveBriefingContext } from "./resolve-context";

const KEY = "A".repeat(24); // a well-formed access key

const attendee = (over: Partial<Attendee> = {}): Attendee =>
  ({
    id: "att-1",
    eventId: "ev-1",
    workspaceId: "ws-1",
    guestlistId: "gl-1",
    status: "approved",
    deletedAt: null,
    ...over,
  }) as unknown as Attendee;

const liveEvent = { deletedAt: null, status: "active" };
const liveWorkspace = { deactivatedAt: null };

const makeRepos = (over: {
  attendee?: Attendee | null;
  event?: { deletedAt: Date | null; status: string } | null;
  workspace?: { deactivatedAt: Date | null } | null;
}) => {
  const findByAccessKey = vi.fn(async () => over.attendee ?? null);
  const repos = {
    attendees: { findByAccessKey },
    events: { findById: vi.fn(async () => over.event ?? null) },
    workspaces: { findById: vi.fn(async () => over.workspace ?? null) },
  };
  return {
    repos: repos as unknown as Parameters<typeof resolveBriefingContext>[0],
    findByAccessKey,
  };
};

describe("resolveBriefingContext", () => {
  it("rejects an invalid key format pre-DB (invalid_key, no lookup)", async () => {
    const { repos, findByAccessKey } = makeRepos({ attendee: attendee() });
    const result = await resolveBriefingContext(repos, "too-short");
    expect(result.kind).toBe("invalid_key");
    expect(findByAccessKey).not.toHaveBeenCalled();
  });

  it("treats an unknown key as invalid_key (enumeration probe)", async () => {
    const { repos } = makeRepos({ attendee: null });
    expect((await resolveBriefingContext(repos, KEY)).kind).toBe("invalid_key");
  });

  it("gates a non-Approved attendee", async () => {
    for (const status of ["pending", "declined"] as const) {
      const { repos } = makeRepos({
        attendee: attendee({ status: status as Attendee["status"] }),
        event: liveEvent,
        workspace: liveWorkspace,
      });
      expect((await resolveBriefingContext(repos, KEY)).kind).toBe("gated");
    }
  });

  it("gates a missing/deleted/archived event", async () => {
    const cases = [
      null,
      { deletedAt: new Date(), status: "active" },
      { deletedAt: null, status: "archived" },
    ];
    for (const event of cases) {
      const { repos } = makeRepos({
        attendee: attendee(),
        event,
        workspace: liveWorkspace,
      });
      expect((await resolveBriefingContext(repos, KEY)).kind).toBe("gated");
    }
  });

  it("gates a missing/deactivated workspace", async () => {
    const cases = [null, { deactivatedAt: new Date() }];
    for (const workspace of cases) {
      const { repos } = makeRepos({
        attendee: attendee(),
        event: liveEvent,
        workspace,
      });
      expect((await resolveBriefingContext(repos, KEY)).kind).toBe("gated");
    }
  });

  it("returns ok with the bounded context for a live Approved attendee", async () => {
    const { repos } = makeRepos({
      attendee: attendee(),
      event: liveEvent,
      workspace: liveWorkspace,
    });
    const result = await resolveBriefingContext(repos, KEY);
    expect(result).toEqual({
      kind: "ok",
      attendee: expect.objectContaining({ id: "att-1" }),
      context: {
        attendeeId: "att-1",
        eventId: "ev-1",
        workspaceId: "ws-1",
        guestlistId: "gl-1",
      },
    });
  });
});
